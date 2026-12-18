# Test an EigenScope integration

Run the published sample cases against an EigenScope service using SDK **0.2.19**, with local simulators providing the external systems. Visit [EigenScope Integrations](https://eigenscope.guardianai.network/integrations) and the [Package Registry](https://eigenscope.guardianai.network/registry) for all 25 downloadable kits (24 store listings) and packages.

## Install and configure

```sh
uv sync --locked --all-extras
export ORTHOCORE_BASE_URL=https://eigenscope.guardianai.network
# Set ORTHOCORE_API_KEY using your shell or secret manager.
uv run --frozen eigenscope-lab live --output results/live.json
```

HTTPS is required except for loopback sidecars. The base URL must be an origin without credentials, a path, query string or fragment. The lab reads the key from the environment. `.env.example` documents the variables; it is not loaded automatically.

Live tests send the fixed synthetic cases in `src/eigenscope_lab/fixtures.py` to your configured service. Hosted usage follows your service plan. Each invocation consumes or scrubs the temporary mappings it creates.

## What the runner checks

1. Decompose each case through the official SDK's general or domain-specific method.
2. Check private-value removal, required task terms and the specified untrusted-content conditions.
3. Send the protected core through the OpenAI HTTP client to the local echo provider, which preserves the response text and symbol slots exactly.
4. Rehydrate through the official SDK/API; check restored identifiers, mapping consumption and replay rejection.
5. Scrub any remaining mapping created by the invocation, including after a provider failure.
6. For robotics, telecom, Oil & Gas, healthcare, RAG, legal and finance, exercise the scenario adapter with the returned core.

The SDK uses its public transport hook for bounded HTTP requests, with redirects and environment proxies disabled. Authentication, policy, canonicalization and response validation remain in the official SDK. The runner tracks only its own returned mapping handles in memory, including handles from responses rejected by SDK validation.

Required-term assertions cover the stated sample contract. The deterministic provider isolates round-trip behavior from model reasoning. See [architecture and fidelity](architecture.md) for the systems exercised by each scenario.

## Workbench controls

The workbench group calls `/api/workbench/decompose` with six arithmetic cases and three malformed policy types. It checks final answers and mapping consumption. A schema test passes only for a schema-specific rejection; authentication, rate-limit and separation-gate responses have separate meanings.

## Select or repeat cases

```sh
uv run --frozen eigenscope-lab live --case robotics --output results/robotics-live.json
uv run --frozen eigenscope-lab live --case workbench --output results/workbench.json
uv run --frozen eigenscope-lab live --repeat 3 --timeout 15 --output results/repeated.json
```

Other case IDs are `coding`, `tool-injection`, `telecom`, `oil-gas`, `healthcare`, `rag`, `legal`, `finance`, `email` and `unicode`. Multimodal HTTP endpoints (`/v1/decompose/{audio,image,video}` and `/v1/rehydrate/media`) can be selected explicitly with `--case multimodal`, `multimodal-audio`, `multimodal-image` or `multimodal-video`. Requests run sequentially. Repeat applies to SDK and multimodal cases, is capped at ten and leaves the workbench controls as a single pass.

`--case tools` is an alias for `--case tool-injection`, matching the local `eigenscope-lab run tools` scenario. Both live names run the same SDK workflow and report the canonical `tool-injection` case.

## Standalone CLI & Live Enclave Verification

The integration lab's `uv.lock` test runner remains pinned at `eigenscope-sdk==0.2.19` so locked `uv run --frozen` checks remain byte-reproducible. To exercise the standalone `eigenscope` CLI and live enclave attestation verifier outside the locked runner, install **`eigenscope-sdk==0.2.24`** in an isolated environment or via `uvx`:

```sh
pip install --upgrade "eigenscope-sdk==0.2.24"

# 1. Verify hardware enclave certificate chain, AMD KDS collateral, and Ed25519 release metadata
eigenscope verify-enclave --endpoint https://eigenscope.guardianai.network --full-7stage --json

# 2. Decompose -> optional external provider command -> single-use rehydrate + REVOKED_SCRUBBED check
eigenscope protect --text "Wire transfer $48000 for Alex Rivera acct 4421-9910" --dry-run

# 3. Sparkplug B / Ignition UNS bridge CLI flags
python3 sparkplug_uns_bridge.py --sample --topic "spBv1.0/PermianBasin/NDATA/Separator-04" --verify-receipt --json
python3 sparkplug_uns_bridge.py --payload-json '{"wellhead_psi":1420,"operator":"M. Vance","badge":"4481"}' --verify-receipt --json
```

`--dry-run` executes decompose and ticket lifecycle verification without calling an external LLM provider; pass `--provider-cmd` (using stdin/stdout placeholders) to execute end-to-end decompose -> customer provider -> rehydrate with automatic `REVOKED_SCRUBBED` receipt verification.

## Automatic zero-tag privacy challenges

Use the opt-in challenge group to test beyond the sample workflows:

```sh
uv run --frozen eigenscope-lab live --case challenges --output results/challenges.json
uv run --frozen eigenscope-lab live --case challenge-tasks --output results/task-challenges.json
uv run --frozen eigenscope-lab live --case challenge-privacy --output results/privacy-challenges.json
```

The challenge group runs 18 suites per iteration: nine exact-answer cases and nine natural privacy cases. `challenge-tasks` selects the nine answer cases. `challenge-privacy` selects the nine privacy cases.

The primary privacy inputs are natural user/developer requests containing synthetic customer names, account references, email addresses, internal routes, coordinates and multilingual/NFC/NFD values. Their prompts carry no privacy cue words, wrappers or meta-instructions identifying which values to remove. Expected sensitive spans and public task requirements live in the test definition outside the prompt.

Privacy cases call the official SDK and require a nonempty protected core, absence of the expected sensitive values and preservation of the public task constraints. They exercise natural workflows with required public values and output instructions. Fixture validation rejects privacy cue words, wrappers and removal directives before any service call. The published fixture set contains only natural requests.

A sensitive-value leak in a valid natural case is a `P0` failure. Authentication, transport errors and request refusals retain their own results and cannot establish successful privacy protection.

An empty or error response cannot pass the privacy check. Mapping handles stay in memory, and cleanup covers only handles created by that invocation.

Answer tasks cover decimals, unit conversion, ranges, literal output, structured JSON and conditional logic. The actual workbench answer is compared with the fixed expected result; no echo provider supplies the answer. JSON answers reject duplicate keys, extra keys and wrong value types.

`all` runs 25 suites: 11 SDK text workflows (`coding`, `tool-injection`, `telecom`, `robotics`, `oil-gas`, `healthcare`, `rag`, `legal`, `finance`, `email`, `unicode`), nine workbench controls, three media workflows, and RAG through both the official SDK and HTTP API. `--case rag` selects the RAG text workflow and both retrieval pipelines, including the SDK's `rag_ingest`, `rag_retrieve` and `rag_evaluate` methods. Challenges run when explicitly selected. Challenge `--repeat` repeats every selected case and is capped at ten. Reports contain check outcomes and separate HTTP/SDK plus cleanup wall times, without response bodies, credentials or mapping handles. Inspect failed expectations before drawing conclusions about your deployment. Unit tests and default `serve` make no live calls; `serve --live` uses server-side `ORTHOCORE_API_KEY`.

Timings identify SDK, local-provider and complete-workflow boundaries. SDK wall time includes serialization, network requests, service execution and response validation. Reports record the sample count; compare runs using the same client, configuration and environment.

## TypeScript

```sh
cd typescript
npm ci --ignore-scripts
npm test
npm run typecheck
npm run live
```

The server-side example reads `ORTHOCORE_API_KEY` and passes it as `bearerToken`. It runs coding, telecom, robotics, Oil & Gas, healthcare, Legal, a RAG text boundary and multimodal HTTP cases with a deterministic provider echo. It also calls the official `ragIngest`, `ragRetrieve` and `ragEvaluate` methods directly, retaining a failed stage and cleaning up its own mappings when the SDK rejects a response. The Python runner separately exercises the local provider over HTTP. See the [TypeScript guide](../typescript/README.md).

## Read and share results

Results contain checks, timings and structured error codes. Python CLI exit codes are **0** for passing checks, **1** for a failed contract, **2** for missing configuration or prerequisites, and **3** for a test-runner error. A failed check remains visible in the report.

Generated results stay in the ignored `results/` folder. Credentials, mapping handles and raw exception messages are excluded. Review any JSON or screenshots before sharing them, and use the [security reporting process](../SECURITY.md) for vulnerabilities.
