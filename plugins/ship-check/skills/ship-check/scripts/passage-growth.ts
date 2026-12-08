#!/usr/bin/env bun
// Lists the document sections, paragraphs and list items a change made much longer than the ones beside them, for
// the ship-check `Docs:` line and the docs reviewer's dispatch. Each changed passage at the head is compared with its
// siblings and with the merge base, so it is listed whether it was written too long or grew over several commits.
// Arguments are the documents to measure. It prints the text that follows `Long passages:`; `--json` prints
// the full result. Exit codes: 0 measured, 2 git failure, 1 any other error.
import { execFileSync } from "node:child_process"
import { parseArgs } from "node:util"

/**
 * One subject in a document:
 * - `block`: a paragraph with the list, code and indented text that follow it
 * - `item`: one top-level list item with its indented text
 * Blocks are compared with the other blocks of their section, and items with the other items of their block.
 */
export type Passage = {
  kind: "block" | "item"
  heading: string
  section: number
  block: number
  line: number
  text: string
  words: number
}

/** A heading of level 2 or deeper with all the prose under it, its subsections included. */
type Section = {
  heading: string
  level: number
  /** The headings above this one, without the document's title, so a new title changes no section's path. */
  ancestors: string[]
  line: number
  /** The `section` numbers of the passages it holds, from its own to its last subsection's. */
  first: number
  last: number
  text: string
  words: number
}

export type LongPassage = {
  path: string
  kind: Passage["kind"] | "section"
  heading: string
  /** The passage's opening words, or `whole section`. */
  label: string
  line: number
  baseWords: number
  headWords: number
  /** Null when the passage has fewer than two siblings to compare with. */
  siblingMedian: number | null
}

export type PassageReport = { line: string; entries: LongPassage[] }

/** A passage that gained fewer words than this is never listed, however short its siblings are. */
const MIN_ADDED_WORDS = 40

/** A passage that was already long and gained less than this share of its length is not this change's doing. */
const MIN_GROWTH_SHARE = 0.25

/** A changed passage over this many times its siblings' median length is listed. */
const SIBLING_RATIO = 2

/** A passage with fewer than two siblings is listed at this length. A new section's one passage stays under it. */
const LONG_WITHOUT_SIBLINGS = 300

/** A section shorter than this is never listed, because in a guide of 80-word sections a useful one can run to 200. */
const MIN_LONG_SECTION = 250

/** The share of the shorter passage's words the two versions must have in common to count as one passage. */
const SAME_PASSAGE_OVERLAP = 0.6

const HEADING_RE = /^(?<marks>#{1,6})\s+(?<title>.+?)\s*#*$/
const FENCE_RE = /^\s*(?<marker>`{3,}|~{3,})/
const LIST_ITEM_RE = /^(?:[-*+]|\d+[.)])\s/

class GitError extends Error {}

const splitWords = (text: string): string[] => text.split(/\s+/).filter((word) => word !== "")

const median = (values: readonly number[]): number => {
  const sorted = values.toSorted((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const upper = sorted[middle] ?? 0
  return sorted.length % 2 === 1 ? upper : Math.round(((sorted[middle - 1] ?? 0) + upper) / 2)
}

type ProseLine = { number: number; text: string }
type Block = { heading: string; section: number; lines: ProseLine[] }
type Heading = { title: string; level: number; line: number }

/**
 * Groups a document's prose into blocks and lists its headings, where `section` 1 is the first heading's text. A
 * block starts at a paragraph and runs through the lists and indented text after it; a section that opens with a
 * list starts a block at that list. Code fences, tables and frontmatter hold no prose, so their words are left out.
 */
const splitBlocks = (markdown: string): { headings: Heading[]; blocks: Block[] } => {
  const headings: Heading[] = []
  const blocks: Block[] = []
  const lines = markdown.split("\n")
  const frontmatterEnd = lines[0] === "---" ? lines.indexOf("---", 1) : -1
  // The parser's position, which each line updates for the next one.
  let heading = ""
  let fence: string | null = null
  let block: Block | null = null
  let afterBlank = true

  for (const [index, text] of lines.entries()) {
    if (index <= frontmatterEnd) continue

    const marker = FENCE_RE.exec(text)?.groups?.marker

    if (fence) {
      if (marker?.startsWith(fence) && text.trim() === marker) fence = null
      continue
    }
    if (marker) {
      fence = marker
      continue
    }

    const { marks, title } = HEADING_RE.exec(text)?.groups ?? {}

    if (marks && title) {
      heading = title
      headings.push({ title, level: marks.length, line: index + 1 })
      block = null
      afterBlank = true
      continue
    }
    if (text.trim() === "" || text.startsWith("|")) {
      afterBlank = true
      continue
    }

    const continuesBlock = /^\s/.test(text) || LIST_ITEM_RE.test(text) || !afterBlank

    if (!block || !continuesBlock) {
      block = { heading, section: headings.length, lines: [] }
      blocks.push(block)
    }
    block.lines.push({ number: index + 1, text })
    afterBlank = false
  }
  return { headings, blocks }
}

/** The headings above one heading, nearest last: each is the closest earlier one of a lower level than the next. */
const findAncestors = (headings: readonly Heading[], index: number): Heading[] => {
  const level = headings[index]?.level ?? 0
  const parentIndex = headings.findLastIndex((candidate, candidateIndex) => candidateIndex < index && candidate.level < level)
  const parent = headings[parentIndex]
  return parent ? [...findAncestors(headings, parentIndex), parent] : []
}

const splitSections = (markdown: string): Section[] => {
  const { headings, blocks } = splitBlocks(markdown)
  return headings.flatMap(({ title, level, line }, index) => {
    if (level < 2) return []

    const nextOutside = headings.findIndex((candidate, candidateIndex) => candidateIndex > index && candidate.level <= level)
    const first = index + 1
    const last = nextOutside === -1 ? headings.length : nextOutside
    const ancestors = findAncestors(headings, index).filter((ancestor) => ancestor.level > 1)
    const proseLines = blocks.filter((block) => block.section >= first && block.section <= last).flatMap((block) => block.lines)
    const text = proseLines.map((proseLine) => proseLine.text.trim()).join(" ")
    return [{ heading: title, level, ancestors: ancestors.map((ancestor) => ancestor.title), line, first, last, text, words: splitWords(text).length }]
  })
}

/** Each top-level list item of a block, with the indented lines under it. */
const splitItems = (block: Block): ProseLine[][] => {
  const itemStarts = block.lines.flatMap((line, index) => (LIST_ITEM_RE.test(line.text) ? [index] : []))
  return itemStarts.map((start, order) => block.lines.slice(start, itemStarts[order + 1]))
}

/** Every passage of a document, each block followed by its list items. */
export const splitPassages = (markdown: string): Passage[] => {
  return splitBlocks(markdown).blocks.flatMap((block, blockIndex) => {
    const toPassage = (kind: Passage["kind"], lines: readonly ProseLine[]): Passage => {
      const text = lines.map((line) => line.text.trim()).join(" ")
      const line = lines[0]?.number ?? 0
      return { kind, heading: block.heading, section: block.section, block: blockIndex, line, text, words: splitWords(text).length }
    }
    const items = splitItems(block).map((lines) => toPassage("item", lines))
    const opensWithList = block.lines.slice(0, 1).some((line) => LIST_ITEM_RE.test(line.text))
    // A bare list is a set of passages, not one passage, so only its items are measured.
    return opensWithList ? items : [toPassage("block", block.lines), ...items]
  })
}

const countCommonWords = (left: string, right: string): number => {
  const remaining = new Map<string, number>()
  for (const word of splitWords(left)) remaining.set(word, (remaining.get(word) ?? 0) + 1)
  const commonWords = splitWords(right).filter((word) => {
    const count = remaining.get(word) ?? 0

    if (count > 0) remaining.set(word, count - 1)
    return count > 0
  })
  return commonWords.length
}

type MeasuredText = { text: string; words: number }

/** The earlier version of a changed passage: the candidate that shares most of its words, or null for a new one. */
const findBaseVersion = (passage: MeasuredText, candidates: readonly MeasuredText[]): MeasuredText | null => {
  const scored = candidates
    .filter((candidate) => candidate.words > 0)
    .map((candidate) => {
      const common = countCommonWords(passage.text, candidate.text)
      return { candidate, common, overlap: common / Math.min(passage.words, candidate.words) }
    })
    .filter((score) => score.overlap >= SAME_PASSAGE_OVERLAP)
    .toSorted((a, b) => b.common - a.common)
  return scored[0]?.candidate ?? null
}

const labelFor = (text: string): string => {
  const words = splitWords(text.replace(LIST_ITEM_RE, "").replaceAll("**", ""))
  return words.length > 6 ? `${words.slice(0, 6).join(" ")}…` : words.join(" ")
}

const areSiblings = (left: Passage, right: Passage): boolean => {
  if (left === right || left.kind !== right.kind) return false
  return left.kind === "block" ? left.section === right.section : left.block === right.block
}

const isLong = (params: { headWords: number; baseWords: number; siblingMedian: number | null }): boolean => {
  const { headWords, baseWords, siblingMedian } = params
  const addedWords = headWords - baseWords

  if (addedWords < MIN_ADDED_WORDS || addedWords < MIN_GROWTH_SHARE * baseWords) return false
  return siblingMedian === null ? headWords >= LONG_WITHOUT_SIBLINGS : headWords > SIBLING_RATIO * siblingMedian
}

const hasSameParent = (left: Section, right: Section): boolean => left.ancestors.join("\n") === right.ancestors.join("\n")

const hasSamePath = (left: Section, right: Section): boolean => left.heading === right.heading && hasSameParent(left, right)

/** The sections a change made long, each compared with the sections of its level under the same parent heading. */
const findLongSections = (params: { base: string; head: string }): { section: Section; baseWords: number; siblingMedian: number }[] => {
  const baseSections = splitSections(params.base)
  const headSections = splitSections(params.head)
  // What a rename leaves in the base. A section still in the head keeps its own history, so a new section that
  // shares common words with a large one beside it is measured as new.
  const goneSections = baseSections.filter((section) => !headSections.some((candidate) => hasSamePath(section, candidate)))

  const longSections = headSections.flatMap((section) => {
    const siblings = headSections.filter((other) => other !== section && other.level === section.level && hasSameParent(other, section))

    if (siblings.length < 2 || section.words < MIN_LONG_SECTION) return []

    const renamedFrom = goneSections.filter((candidate) => candidate.level === section.level)
    const baseVersion = baseSections.find((candidate) => hasSamePath(candidate, section)) ?? findBaseVersion(section, renamedFrom)
    const baseWords = baseVersion?.words ?? 0
    const siblingMedian = median(siblings.map((sibling) => sibling.words))
    return isLong({ headWords: section.words, baseWords, siblingMedian }) ? [{ section, baseWords, siblingMedian }] : []
  })
  return longSections.filter(({ section }) => {
    return !longSections.some(({ section: outer }) => outer !== section && outer.first <= section.first && section.last <= outer.last)
  })
}

/** The passages of one document that its change made long. A listed section stands for everything inside it. */
export const findLongPassages = (params: { path: string; base: string; head: string }): LongPassage[] => {
  const longSections = findLongSections(params)
  const sectionEntries = longSections.map(({ section, baseWords, siblingMedian }): LongPassage => {
    const { heading, line, words: headWords } = section
    return { path: params.path, kind: "section", heading, label: "whole section", line, baseWords, headWords, siblingMedian }
  })
  const isInLongSection = (passage: Passage): boolean => {
    return longSections.some(({ section }) => section.first <= passage.section && passage.section <= section.last)
  }

  const basePassages = splitPassages(params.base)
  const headPassages = splitPassages(params.head)
  const baseTexts = new Set(basePassages.map((passage) => passage.text))
  const headTexts = new Set(headPassages.map((passage) => passage.text))
  const replacedPassages = basePassages.filter((passage) => !headTexts.has(passage.text))

  const measured = headPassages
    .filter((passage) => !baseTexts.has(passage.text) && !isInLongSection(passage))
    .map((passage) => {
      const siblingWords = headPassages.filter((other) => areSiblings(passage, other)).map((sibling) => sibling.words)
      const siblingMedian = siblingWords.length >= 2 ? median(siblingWords) : null
      const sameKind = replacedPassages.filter((candidate) => candidate.kind === passage.kind)
      return { passage, baseWords: findBaseVersion(passage, sameKind)?.words ?? 0, siblingMedian }
    })
  const longPassages = measured.filter(({ passage, baseWords, siblingMedian }) => {
    return isLong({ headWords: passage.words, baseWords, siblingMedian })
  })
  const longBlocks = new Set(longPassages.filter(({ passage }) => passage.kind === "block").map(({ passage }) => passage.block))

  const passageEntries = longPassages
    // An item inside a listed block is part of the same problem, so only the block is reported.
    .filter(({ passage }) => passage.kind === "block" || !longBlocks.has(passage.block))
    .map(({ passage, baseWords, siblingMedian }): LongPassage => {
      const { kind, heading, line, words: headWords } = passage
      return { path: params.path, kind, heading, label: labelFor(passage.text), line, baseWords, headWords, siblingMedian }
    })
  return [...sectionEntries, ...passageEntries].toSorted((a, b) => a.line - b.line)
}

export const formatLine = (entries: readonly LongPassage[]): string => {
  if (entries.length === 0) return "none"
  return entries
    .map((entry) => {
      const comparison = entry.siblingMedian === null ? "no siblings to compare" : `siblings' median ${entry.siblingMedian}`
      const label = entry.kind === "section" ? entry.label : `"${entry.label}"`
      return `${entry.path}:${entry.line} § ${entry.heading}, ${label}: ${entry.baseWords} → ${entry.headWords} words (${comparison})`
    })
    .join("; ")
}

const git = (repo: string, args: readonly string[]): string => {
  try {
    return execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] })
  } catch (error) {
    throw new GitError(`git ${args.join(" ")} failed: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/** A document's text at a commit, or null when the commit does not hold it. */
const readAt = (params: { repo: string; commit: string; path: string }): string | null => {
  const listed = git(params.repo, ["ls-tree", "--name-only", "--full-tree", params.commit, "--", params.path])
  return listed === "" ? null : git(params.repo, ["show", `${params.commit}:${params.path}`])
}

export const run = (options: { repo: string; from: string; to: string; paths: readonly string[] }): PassageReport => {
  const { repo, from, to, paths } = options
  const entries = paths.flatMap((path) => {
    const base = readAt({ repo, commit: from, path })
    const head = readAt({ repo, commit: to, path })

    // A mistyped path would otherwise read as a document with nothing long in it.
    if (base === null && head === null) throw new Error(`no document at ${path} in ${from} or ${to}`)
    return findLongPassages({ path, base: base ?? "", head: head ?? "" })
  })
  return { line: formatLine(entries), entries }
}

const main = (): void => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      repo: { type: "string", default: process.cwd() },
      from: { type: "string" },
      to: { type: "string" },
      json: { type: "boolean", default: false },
    },
  })

  if (!values.from || !values.to || positionals.length === 0) {
    throw new Error("usage: passage-growth.ts [--repo <root>] --from <merge base> --to <head> [--json] <document>...")
  }
  const report = run({ repo: values.repo, from: values.from, to: values.to, paths: positionals })
  process.stdout.write(values.json ? `${JSON.stringify(report, null, 2)}\n` : `${report.line}\n`)
}

if (import.meta.main) {
  try {
    main()
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exit(error instanceof GitError ? 2 : 1)
  }
}
