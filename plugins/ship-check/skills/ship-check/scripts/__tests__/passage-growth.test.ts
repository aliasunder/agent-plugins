import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, describe, it } from "node:test"
import { fileURLToPath } from "node:url"

import { findLongPassages, formatLine, splitPassages } from "../passage-growth.ts"

const SCRIPT_PATH = fileURLToPath(new URL("../passage-growth.ts", import.meta.url))

/** A run of distinct words, so two passages built from different prefixes share none. */
const prose = (prefix: string, count: number): string => Array.from({ length: count }, (_, index) => `${prefix}${index}`).join(" ")

/** A section whose three passages each describe one tool. */
const toolSection = (passages: readonly string[]): string => ["## Files", ...passages].join("\n\n")

describe("splitPassages", () => {
  it("reads a paragraph and the list under it as one block, with each item measured too", () => {
    const markdown = "## Files\n\nThe move tool:\n\n- first item\n  wrapped line\n- second item\n\nThe list tool.\n"
    assert.deepEqual(splitPassages(markdown), [
      { kind: "block", heading: "Files", section: 1, block: 0, line: 3, text: "The move tool: - first item wrapped line - second item", words: 11 },
      { kind: "item", heading: "Files", section: 1, block: 0, line: 5, text: "- first item wrapped line", words: 5 },
      { kind: "item", heading: "Files", section: 1, block: 0, line: 7, text: "- second item", words: 3 },
      { kind: "block", heading: "Files", section: 1, block: 1, line: 9, text: "The list tool.", words: 3 },
    ])
  })

  it("measures only the items of a section that is a bare list", () => {
    const passages = splitPassages("## Hidden paths\n\n- one\n- two\n")
    assert.deepEqual(passages.map(({ kind, text }) => ({ kind, text })), [
      { kind: "item", text: "- one" },
      { kind: "item", text: "- two" },
    ])
  })

  it("leaves out frontmatter, tables and fenced code, a heading inside the fence included", () => {
    const markdown = "---\ntitle: x\n---\n\n# Guide\n\nRun it:\n\n```bash\n# not a heading\nnpm test\n```\n\n| a | b |\n| - | - |\n"
    assert.deepEqual(splitPassages(markdown), [{ kind: "block", heading: "Guide", section: 1, block: 0, line: 7, text: "Run it:", words: 2 }])
  })
})

describe("findLongPassages", () => {
  const siblings = [prose("read", 60), prose("write", 80), prose("delete", 70)]

  it("lists a new passage over twice its siblings' median, with both counts", () => {
    const entries = findLongPassages({ path: "ARCHITECTURE.md", base: toolSection(siblings), head: toolSection([...siblings, prose("move", 141)]) })
    assert.deepEqual(entries, [
      { path: "ARCHITECTURE.md", kind: "block", heading: "Files", label: "move0 move1 move2 move3 move4 move5…", line: 9, baseWords: 0, headWords: 141, siblingMedian: 70 },
    ])
  })

  it("leaves a new passage alone at exactly twice its siblings' median", () => {
    assert.deepEqual(findLongPassages({ path: "a.md", base: toolSection(siblings), head: toolSection([...siblings, prose("move", 140)]) }), [])
  })

  it("measures growth from the base, so a passage that grew over several commits is listed once at its full growth", () => {
    const base = toolSection([...siblings, prose("move", 100)])
    const head = toolSection([...siblings, `${prose("move", 100)} ${prose("added", 60)}`])
    const entries = findLongPassages({ path: "a.md", base, head })
    assert.deepEqual(entries.map(({ baseWords, headWords }) => ({ baseWords, headWords })), [{ baseWords: 100, headWords: 160 }])
  })

  it("leaves alone a long passage that the change did not touch", () => {
    const base = toolSection([...siblings, prose("move", 400)])
    assert.deepEqual(findLongPassages({ path: "a.md", base, head: `${base}\n\nOne more line.` }), [])
  })

  it("leaves alone a passage that was already long and grew by less than a quarter", () => {
    const base = toolSection([...siblings, prose("move", 400)])
    const head = toolSection([...siblings, `${prose("move", 400)} ${prose("added", 99)}`])
    assert.deepEqual(findLongPassages({ path: "a.md", base, head }), [])
  })

  it("leaves alone a passage that gained fewer than 40 words, however short its siblings are", () => {
    const shortSiblings = [prose("read", 5), prose("write", 5)]
    const base = toolSection(shortSiblings)
    assert.deepEqual(findLongPassages({ path: "a.md", base, head: toolSection([...shortSiblings, prose("move", 39)]) }), [])
  })

  it("lists one list item that outgrew the other items of its list", () => {
    const items = [prose("one", 30), prose("two", 30), prose("three", 30)].map((item) => `- ${item}`)
    const head = ["## Hidden paths", "", ...items, `- ${prose("move", 90)}`].join("\n")
    const entries = findLongPassages({ path: "SECURITY.md", base: ["## Hidden paths", "", ...items].join("\n"), head })
    assert.deepEqual(entries, [
      { path: "SECURITY.md", kind: "item", heading: "Hidden paths", label: "move0 move1 move2 move3 move4 move5…", line: 6, baseWords: 0, headWords: 91, siblingMedian: 31 },
    ])
  })

  it("reports a long block once, not again for the long item inside it", () => {
    const move = `${prose("lead", 10)}\n\n- ${prose("short", 5)}\n- ${prose("tiny", 5)}\n- ${prose("long", 200)}`
    const entries = findLongPassages({ path: "a.md", base: toolSection(siblings), head: toolSection([...siblings, move]) })
    assert.deepEqual(entries.map(({ line, headWords }) => ({ line, headWords })), [{ line: 9, headWords: 223 }])
  })

  it("lists a passage with no siblings only from 300 words", () => {
    const measure = (words: number): number => findLongPassages({ path: "a.md", base: "", head: `## New\n\n${prose("move", words)}` }).length
    assert.deepEqual([measure(299), measure(300)], [0, 1])
  })
})

describe("findLongPassages on whole sections", () => {
  /** One section as two paragraphs of equal length, so neither paragraph is long beside the other. */
  const section = (heading: string, prefix: string, words: number): string => {
    return `${heading}\n\n${prose(`${prefix}a`, Math.ceil(words / 2))}\n\n${prose(`${prefix}b`, Math.floor(words / 2))}`
  }
  const guide = [section("## Memory", "memory", 70), section("## Files", "files", 40), section("## Deleting", "deleting", 170)]
  const summarize = (params: { base: string[]; head: string[] }) => {
    const entries = findLongPassages({ path: "GUIDE.md", base: params.base.join("\n\n"), head: params.head.join("\n\n") })
    return entries.map(({ kind, heading, baseWords, headWords, siblingMedian }) => ({ kind, heading, baseWords, headWords, siblingMedian }))
  }

  it("lists a new section over twice its sibling sections' median, at its heading's line", () => {
    const head = ["# Guide", section("## Search", "search", 250), ...guide].join("\n\n")
    assert.deepEqual(findLongPassages({ path: "GUIDE.md", base: ["# Guide", ...guide].join("\n\n"), head }), [
      { path: "GUIDE.md", kind: "section", heading: "Search", label: "whole section", line: 3, baseWords: 0, headWords: 250, siblingMedian: 70 },
    ])
  })

  it("leaves a section under 250 words alone, however short its siblings are", () => {
    assert.deepEqual(summarize({ base: guide, head: [...guide, section("## Search", "search", 249)] }), [])
  })

  it("measures a subsection from its own base, not from the larger section that holds it", () => {
    const subsections = [section("### Tokens", "tokens", 100), section("### Headers", "headers", 120), section("### Limits", "limits", 110)]
    const base = ["## Infrastructure", ...subsections, section("### Paths", "paths", 300), ...guide]
    const head = ["## Infrastructure", ...subsections, `${section("### Paths", "paths", 300)}\n\n${prose("added", 150)}`, ...guide]
    assert.deepEqual(summarize({ base, head }), [{ kind: "section", heading: "Paths", baseWords: 300, headWords: 450, siblingMedian: 110 }])
  })

  it("keeps apart two sections with the same heading under different parents", () => {
    const siblings = [section("### Cost", "cost", 60), section("### Undo", "undo", 60)]
    const otherSiblings = [section("### Price", "price", 60), section("### Revert", "revert", 60)]
    const tunnel = ["## Tunnel", section("### How it works", "tunnel", 60), ...siblings]
    const base = [...tunnel, "## Gateway", section("### How it works", "gateway", 300), ...otherSiblings]
    const head = [...tunnel, "## Gateway", `${section("### How it works", "gateway", 300)}\n\n${prose("added", 100)}`, ...otherSiblings]
    assert.deepEqual(summarize({ base, head }), [{ kind: "section", heading: "How it works", baseWords: 300, headWords: 400, siblingMedian: 60 }])
  })

  it("follows a renamed section by its words", () => {
    const base = [...guide, section("## Search", "search", 400)]
    assert.deepEqual(summarize({ base, head: [...guide, section("## Search in another language", "search", 400)] }), [])
  })

  // The section shares every word with the larger one, so only their headings tell them apart.
  const large = `## Tools\n\n${prose("tool", 900)}\n\n${prose("shared", 300)}`
  const searchLikeLarge = `## Search\n\n${prose("shared", 300)}`
  const searchAsNew = [{ kind: "section", heading: "Search", baseWords: 0, headWords: 300, siblingMedian: 120 }]

  it("measures a new section as new beside a larger changed section that shares its words", () => {
    const head = [...guide, `${large}\n\nOne more line.`, searchLikeLarge]
    assert.deepEqual(summarize({ base: [...guide, large], head }), searchAsNew)
  })

  it("keeps every section's base when the document's title changes", () => {
    const head = ["# Self-hosting", ...guide, large, searchLikeLarge]
    assert.deepEqual(summarize({ base: ["# Guide", ...guide, large], head }), searchAsNew)
  })

  it("does not compare a section with sections under another parent", () => {
    const setup = ["## Setup", section("### Docker", "docker", 300), section("### Windows", "windows", 280)]
    const shortSections = Array.from({ length: 10 }, (_, index) => section(`### Tool ${index}`, `tool${index}x`, 50))
    const others = ["## Reference", ...shortSections, section("## Troubleshooting", "troubleshooting", 500)]
    assert.deepEqual(summarize({ base: [...setup, ...others], head: [...setup, section("### Linux", "linux", 300), ...others] }), [])
  })

  it("compares no section that has a single sibling", () => {
    const only = section("## Memory", "memory", 70)
    assert.deepEqual(summarize({ base: [only], head: [only, section("## Search", "search", 400)] }), [])
  })

  it("reports a long section once, not again for the long subsection and paragraph inside it", () => {
    const search = `## Search\n\n### Models\n\n${prose("models", 20)}\n\n### Keys\n\n${prose("keys", 20)}\n\n### Steps\n\n${prose("lead", 10)}\n\n${prose("tail", 10)}\n\n${prose("steps", 400)}`
    assert.deepEqual(summarize({ base: guide, head: [...guide, search] }), [{ kind: "section", heading: "Search", baseWords: 0, headWords: 460, siblingMedian: 70 }])
  })
})

describe("formatLine", () => {
  it("says none when nothing is long", () => {
    assert.equal(formatLine([]), "none")
  })

  it("names the passage, its growth and what it was compared with", () => {
    const passage = { path: "ARCHITECTURE.md", kind: "block" as const, heading: "Files", label: "`vault_move_file` moves…", line: 451, baseWords: 0, headWords: 527 }
    assert.equal(
      formatLine([{ ...passage, siblingMedian: 92 }, { ...passage, siblingMedian: null }]),
      'ARCHITECTURE.md:451 § Files, "`vault_move_file` moves…": 0 → 527 words (siblings\' median 92); ARCHITECTURE.md:451 § Files, "`vault_move_file` moves…": 0 → 527 words (no siblings to compare)',
    )
  })

  it("says when the entry is a whole section", () => {
    const section = { path: "GUIDE.md", kind: "section" as const, heading: "Search", label: "whole section", line: 433, baseWords: 0, headWords: 362, siblingMedian: 86 }
    assert.equal(formatLine([section]), "GUIDE.md:433 § Search, whole section: 0 → 362 words (siblings' median 86)")
  })
})

describe("the command", () => {
  const repo = mkdtempSync(join(tmpdir(), "probe-passage-growth-"))
  after(() => rmSync(repo, { recursive: true, force: true }))
  const git = (...args: string[]): string => execFileSync("git", ["-C", repo, "-c", "user.name=t", "-c", "user.email=t@t", ...args], { encoding: "utf8" }).trim()
  const commitGuide = (text: string): string => {
    writeFileSync(join(repo, "GUIDE.md"), text)
    git("add", "-A")
    git("commit", "-qm", "guide")
    return git("rev-parse", "HEAD")
  }
  git("init", "-q")
  const siblings = [prose("read", 60), prose("write", 80)]
  const base = commitGuide(toolSection(siblings))
  const head = commitGuide(toolSection([...siblings, prose("move", 200)]))
  const runScript = (...args: string[]) => spawnSync(process.execPath, [SCRIPT_PATH, "--repo", repo, ...args], { encoding: "utf8" })

  it("measures a document between two commits", () => {
    const result = runScript("--from", base, "--to", head, "GUIDE.md")
    assert.equal(result.stdout, 'GUIDE.md:7 § Files, "move0 move1 move2 move3 move4 move5…": 0 → 200 words (siblings\' median 70)\n')
    assert.equal(result.status, 0)
  })

  it("fails on a path neither commit holds, instead of reporting none", () => {
    const result = runScript("--from", base, "--to", head, "GIUDE.md")
    assert.equal(result.stderr, `no document at GIUDE.md in ${base} or ${head}\n`)
    assert.equal(result.status, 1)
  })

  it("exits 2 when git cannot read a commit", () => {
    assert.equal(runScript("--from", "not-a-commit", "--to", head, "GUIDE.md").status, 2)
  })
})
