---
name: update-model-labels
description: Brings admin/model-labels/labels.yaml up to date with the companyGPT fleet. Finds every chat model deployed in companyGPT and companyGPT-Sovereign (latest origin/main) that has no label yet, researches the official provider descriptions (OpenAI, Anthropic, Google, Mistral, STACKIT/open models, Perplexity, Azure), writes DE/EN labels, updates featured/supersededBy, validates and opens a PR. Use when asked to "update the model labels", "add labels for new models", "which models are missing a label" or after a new model reached the fleet.
---

# Update model labels

Maintainer skill for this repo (not a customer skill). It lives in `.github/skills/` with a symlink from
`.claude/skills/`: companyADMIN Library Sync skips `.github/` and symlinks, so it never gets imported into a tenant.
Never put it under `skills/`, which is synced to every tenant and published on docs.company-gpt.com.

Format and rules of the label file: `admin/model-labels/README.md` (read it first). This skill is the procedure.

## 1. Find what is missing

```bash
node .github/skills/update-model-labels/scripts/fleet-models.mjs            # fetches origin of both fleet repos
node .github/skills/update-model-labels/scripts/fleet-models.mjs --json     # machine-readable
```

- Expects `../companyGPT`, `../companyGPT-Sovereign` and `../companyADMIN` next to this repo (`gh repo clone innFactory/companyGPT`,
  `gh repo clone innFactory/companyGPT-Sovereign`), or pass `--fleet <path>,<path>`. It reads `origin/main` with
  `git show`, so local branches and working trees stay untouched (`--ref` for another ref, `--no-fetch` offline).
- What it reads per tenant (`env/**`): `config.tfvars` / `cluster.tfvars` (`models_openai`, `google_models`,
  `anthropic_models`, `bedrock_aws_models`, `azure_models[].model_name`, every `ai_gateway_*_models` except the
  services key, `model_id` of the Vertex Claude lists), every `models:` block in `librechat.yaml`, plus the root
  `variables.tf` defaults of the same variables. Non-chat models (images, speech, OCR, embeddings, the gateway's
  `Microsoft-Decision-*` routing model) are filtered out, matching README "What is not in the list".
- Read the result with judgement:
  - **Provider-prefixed ids** of a labelled model (Bedrock `anthropic.claude-sonnet-5-5`, `eu.` prefix is stripped
    automatically) go into `aliases` of the canonical entry, never a second entry.
  - **"Only in a root variables.tf default"** (today the gpt-3.5/gpt-4/o1 list of `models_openai`): legacy defaults that
    every tenant overrides. No labels unless a tenant really serves them.
  - **Labelled but not deployed anywhere**: may stay (README: until no environment has them). Remove only when asked.
  - The tenant names in the output are for you; don't put customer names into labels, the README or the PR title.
- **Replaced models set to "available" in tenants without their successors**: those tenants lose the model from
  the menu. companyADMIN's label sync hides a `featured` model only where a successor is offered
  (`src/services/label-planner.ts`, `successorOffered`) and never shows an `available` one, so make it `featured`
  with `supersededBy` (README "Menu recommendation"). Ignore `test-migration`-style non-customer environments.
- **supersededBy vs companyADMIN model upkeep chains** (`--admin ../companyADMIN`, reads
  `src/data/model-upkeep.json` on the same ref): upkeep moves agents along chains oldest → newest. Our successors
  should point the same way. Known, intended differences: older GPT-5.x/4.x (labels → Sol/Terra, upkeep → Luna).
  A model with a successor here but "no chain" there is a gap in companyADMIN (agents stay on the old model): note it
  in the PR as a companyADMIN follow-up, don't change this file for it.
- Also look beyond the missing list: a new model often makes an existing entry the *previous* generation (featured →
  available + `supersededBy`), and providers deprecate models. The research below covers the existing featured
  entries of each family too.

## 2. Research the official descriptions

Never write a description from memory: new models postdate any training data. Read the provider's own page and note
the URL. For several providers, research them in parallel (one subagent per provider, each told to quote verbatim and
report which URLs loaded). Collect per model: official display name, the one-line tagline, what it is best for,
status (preview, deprecated, retirement date) and what it replaces.

| Provider | Best source (in this order) | Notes |
| --- | --- | --- |
| OpenAI | 1. `https://developers.openai.com/api/docs/models/<id>.md`: tagline is the first line under the title. 2. Overview `https://developers.openai.com/api/docs/models`: current flagships plus tier wording; older ones under "View all". 3. Launch posts `https://openai.com/index/<slug>/`: positioning and predecessor. | Tiers: **Astra** = most capable, **Sol** = balance of intelligence and cost, **Terra** = fast, visual, writing, **Luna** = most efficient, high volume. Search hits are often localised copies (`/id-ID/`); fetch the English `/index/` URL. Launch pages show no date. |
| Azure (OpenAI deployments, model router) | `https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/models-sold-directly-by-azure`: Azure model ids, version dates (= release dates), retirement. Model router: `https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/model-router`. | No taglines; capability lists only. ~86 KB, grep it. `…/azure/foundry/openai/concepts/models` is 404. |
| Anthropic | 1. `https://platform.claude.com/docs/en/models/overview`: "Description" row = cleanest one-liner, plus API, Bedrock and Vertex ids. 2. `…/docs/en/models/<model>/overview` (e.g. `opus-5-5`): tagline, platform ids, status. 3. Older or retired models: `https://docs.aws.amazon.com/bedrock/latest/userguide/model-cards-anthropic.html` (one sentence per model, including retired ones). 4. `…/docs/en/about-claude/model-deprecations`: dates and official replacements. | `docs.claude.com` redirects to `platform.claude.com`. Launch posts (`anthropic.com/news/…`) and `anthropic.com/claude/<model>` are marketing ("best in the world"); use them for positioning only. Bedrock ids: `anthropic.claude-<model>`, on bedrock-runtime with a `eu.` / `global.` prefix. |
| Google Gemini | 1. `https://aistudio.google.com/docs/models`: ids, display names, one-liners, Stable/Preview, deprecation notes (`ai.google.dev/gemini-api/docs/models` redirects here). 2. `https://docs.cloud.google.com/vertex-ai/generative-ai/docs/models`: short descriptions (sometimes stale). 3. `blog.google` launch posts: dates, positioning, what replaces what. | Gemini 4 tiers: **Carbon** = most powerful (Argon is deprecated, its traffic goes to Carbon), **Neon** = near-frontier at lower latency, **Hydrogen** = fast, Flash successor. No Gemini 4 Flash-Lite yet. `deepmind.google/models/gemini/` has headlines only. WebFetch may cut quotes at ~125 characters. |
| Mistral | Per-model pages `https://docs.mistral.ai/models/<model>-<yy-mm>` (`.md` variant works), e.g. `mistral-medium-3-5-26-04`. Deprecation table: `https://docs.mistral.ai/models`. | The overview page may come back truncated. |
| STACKIT (open models) | 1. `https://docs.stackit.cloud/products/data-and-ai/ai-model-serving/basics/available-shared-models`: one-liner, context, capabilities, tier. 2. `https://docs.stackit.cloud/products/data-and-ai/ai-model-serving/release-notes/`: successors and deprecation dates. 3. The Hugging Face card `https://huggingface.co/<org>/<model>` (the model id is the HF id). | The models page drops a model once it is gone and never shows "deprecated"; only the release notes do. Vendor pages for detail: Alibaba Cloud blog / `github.com/QwenLM` (Qwen), `ai.google.dev/gemma`, `openai.com` (gpt-oss), `llama.com`. Descriptions end with "hosted in Germany". |
| Perplexity | `https://docs.perplexity.ai/docs/sonar/models/sonar-deep-research` ("Best for" column) and `https://docs.perplexity.ai/changelog/changelog` (removals). | Sonar Chat Completions ended 2026-09-27 (requests are rewritten to the Agent API); `sonar-reasoning` and `r1-1776` are removed. `docs.perplexity.ai/models` is 404. |
| `auto*` | `innFactory/ai-gateway`, `docs/auto-router.md` | Router flows per environment, generic wording. |

Aggregators (OpenRouter, Vercel, benchmark blogs) rank high in search but are not sources.

## 3. Write the entries

- **Label**: the provider's display name exactly (`GPT-6.2 Sol`, `Claude Opus 4.5`, `Gemini 4 Carbon`, `Qwen3.8 27B`),
  same in DE and EN.
- **Description**: one line, at most 120 characters, from the user's point of view: what the model is good for, so
  someone can choose without knowing the family. Base it on the official tagline, but no marketing superlatives
  ("best in the world"), no prices, no benchmark numbers. DE and EN say the same thing; DE is natural German
  ("Programmieren", "Agenten-Aufgaben", "Computersteuerung", "Facharbeit"), product and model names unchanged.
  Patterns already in the file: "Stärkstes <Family>: …" / "Most capable <Family>: …" for the top tier, "Ältere
  <Family>-Generation (4.x): …" / "Older <Family> (4.x): …" for previous generations, "…, gehostet in Deutschland" /
  "…, hosted in Germany" for STACKIT.
- **Placement**: inside the provider's block, newest and strongest first; previous generations below.
- **menu / supersededBy** (README "Menu recommendation", "Successors"): the newest model of each family and tier is
  `featured`; the one it replaces gets `supersededBy: [<new id>]` and becomes `available`, or stays `featured` while
  any tenant has it without the successor (the script's gap list). Several generations of one family side by side
  are chained like the upkeep table (Opus 4.6 → 4.7 → 4.8 → 5 → 5.5). Re-point older entries whose
  `supersededBy` named the now-replaced model when they are not chained (e.g. older GPTs that pointed at
  `gpt-6.1-sol` now point at `gpt-6.2-sol`). A model the provider removed or deprecated, with no successor in the file, becomes `available`
  without `supersededBy`.
- **No new keys** in `labels.yaml`: the tenants' companyADMIN rejects the whole file on an unknown key (README "Format
  changes").
- Update the "checked <date>" line under "Sources" in `admin/model-labels/README.md`, and the source table above if a
  URL moved or a provider changed tiers.

## 4. Check

```bash
npm ci && npm run validate && npm test
node .github/skills/update-model-labels/scripts/fleet-models.mjs --no-fetch   # "Missing … (0)", no "available" gaps
```

## 5. Pull request

- Branch from `origin/main` (e.g. `feat/model-labels-<yyyy-mm>`), conventional commit
  `feat(model-labels): …`. No delivery issue: library-only change (root `CLAUDE.md`).
- PR body: the fleet commits the inventory ran against (first line of the script output), the models added (with the
  source URL of each description), featured/successor changes, and provider facts the fleet may need to act on
  (deprecations, retirements, removed APIs). Those go to companyGPT / companyGPT-Sovereign as a separate change, not here.
- After merge, tenants pick the labels up with the companyADMIN label sync; nothing else to deploy.
