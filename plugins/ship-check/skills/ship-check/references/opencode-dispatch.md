# OpenCode dispatches

Read this in OpenCode before the first dispatch, as the ship-check skill's "Apply controls at
every dispatch site" says.

OpenCode V2 uses native `subagent({ agent, description, prompt, model, background: false })`
with the exact dedicated role ID and a concrete `provider/model#variant` reference.
Choose model and effort deliberately from the shared model guide for every
dispatch; generated reviewer roles remain model-free. Use a non-Anthropic,
non-OpenAI model in OpenCode and never Grok. Verify the concrete model ID and
native variant through `tools.opencode.models` (Code Mode permission action
`opencode_models`), following pagination or exact-ID lookup before declaring a
choice absent. Label the actual supported variant; never guess that a vendor's
variant means `high` or `xhigh`. Stop on an explicit unsupported choice.

The models tool enumerates configured provider models and supported variants;
it does not identify the parent's current model or variant. Do not infer parent
identity from catalog/provider order, config or self-description. A requested
parent match, inheritance or effort-only change that must retain the parent
model requires trusted runtime/caller metadata naming that identity. If it is
unavailable, stop and request a concrete model reference. Default selection
chooses an eligible model deliberately from the guide and catalog. Omit controls
only for deliberate inheritance whose required values are verified.
