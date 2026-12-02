# SDK versions and reproducibility

The lab pins the official **0.2.19** Python, TypeScript and Wasm SDK packages (`eigenscope-sdk==0.2.19`, `@eigenscope/sdk@0.2.19`, `@eigenscope/orthocore-wasm@0.2.19`) alongside lockfile integrity hashes. The [EigenScope registry](https://eigenscope.guardianai.network/registry) and [EigenScope Integrations](https://eigenscope.guardianai.network/integrations) list all 0.2.19 SDKs, MCP server (`@eigenscope/mcp-server`), fleet initializer (`@eigenscope/init`), Pi firewall (`@eigenscope/pi-firewall`), and Java 17 / .NET 8 client kits.

| Package | Archive size | Registry / Channel | SHA-256 |
| --- | ---: | --- | --- |
| Python `eigenscope-sdk==0.2.19` (wheel) | 70,449 bytes | PyPI (`eigenscope-sdk`) | `4c809bb386831e5c4dbff4d26ab9026b9f4a8a86edf474b18b347b7270162175` |
| Python `eigenscope-sdk==0.2.19` (sdist) | 66,011 bytes | PyPI (`eigenscope-sdk`) | `b6cd27ee42fba9a24565cb372daacd67f5b9e6bf206220d307a3b3eb6a2587a1` |
| TypeScript `@eigenscope/sdk@0.2.19` | 120,747 bytes | npm (`@eigenscope/sdk`) | `09e45e06045a0bc8d948bf3585e3f33ca7f977e1acfb1e0c5e31580c7f7d64e8` |
| Wasm `@eigenscope/orthocore-wasm@0.2.19` | 59,185 bytes | npm (`@eigenscope/orthocore-wasm`) | `82d0e6abe491f935a971daa26507733a246554aedf0f9ede2ce0552232bb64d1` |

Companion TypeScript CLI / IDE / MCP **0.2.19** packages on npm:

```text
236704d28025cfec39bec95d307a1929016eb86528130889c43bac141332d450  eigenscope-mcp-server-0.2.19.tgz
0743cb580c0fceb2ba16d02e70c4b5e97b2e9d0542fbe460065811eb9731bd69  eigenscope-init-0.2.19.tgz
d6aa41926289f34957203e99e282b5bdc35b8168bc0b739f980ddece047e67c8  eigenscope-pi-firewall-0.2.19.tgz
```

`pyproject.toml` and `uv.lock` enforce the complete SHA-256 of `eigenscope-sdk==0.2.19`. `typescript/package.json` and `typescript/package-lock.json` enforce complete SHA-512 integrity values for `@eigenscope/sdk@0.2.19` and `@eigenscope/orthocore-wasm@0.2.19`. SDK **0.2.19** provides `eigenscope_sdk.connect_model`, `eigenscope_sdk.lab_connector:connect`, `sanitize_oil_gas_production_context`, `sanitize_clinical_phi`, `decompose_6g_ran_intent`, `sanitize_robotics_vla_observation`, `sanitize_tool_output`, RAG ingestion/retrieval/evaluation methods, and multimodal decomposition/rehydration helpers. Model inference uses the separate environment in the [model integration guide](model-integration.md).

## Verified latest client matrix (`0.3.3` lab baseline)

All older pre-latest client packages and snapshot releases are retired. Users are directed exclusively to the verified latest releases below:

| Client / Ecosystem | Pinned Latest Version | Channel |
| --- | --- | --- |
| Python SDK & CLI (`eigenscope-sdk`) | `0.2.19` | PyPI / `uv.lock` |
| TypeScript & Wasm SDKs (`@eigenscope/sdk`, `@eigenscope/orthocore-wasm`) | `0.2.19` | npm / `typescript/package-lock.json` |
| MCP, CLI & Pi Firewall (`@eigenscope/mcp-server`, `@eigenscope/init`, `@eigenscope/pi-firewall`) | `0.2.19` | npm |
| RAG Python & JS Clients (`langchain-eigenscope`, `@eigenscope/langchain`, `llama-index-postprocessor-eigenscope`, `eigenscope-haystack`, `eigenscope-dify-plugin`) | `0.2.19` | PyPI / npm / Dify |
| n8n Verified Community Node (`n8n-nodes-eigenscope`) | `0.2.22` | npm (`npm i n8n-nodes-eigenscope@0.2.22`) |
| Java 17 & C#/.NET 8 (`network.guardianai:eigenscope-sdk`, `eigenscope-spring-ai-rag`, `EigenScope.Sdk`, `EigenScope.SemanticKernel`) | `0.2.19` | Maven Central / NuGet |
| IDE Extensions & Browsers (`eigenscope-vscode-pi`, JetBrains, Antigravity, Chrome/Edge/Firefox/Safari) | `0.2.19` | Marketplaces / GitHub Release `v0.2.19` |
| Microsoft 365 Unified & Word Add-in (`manifest.json`, `manifest.xml`) | `1.0.219` / `1.0.219.0` | Microsoft Partner Center / AppSource |
| EigenScope Integration Lab (`eigenscope-integration-lab`) | `0.3.3` | GitHub Release `v0.3.3` |

These independent pins make each run's client version reproducible. The configured service is selected separately through `ORTHOCORE_BASE_URL`.
