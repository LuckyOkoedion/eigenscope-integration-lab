# EigenScope Integration Lab

[![Lab checks](https://github.com/LuckyOkoedion/eigenscope-integration-lab/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/LuckyOkoedion/eigenscope-integration-lab/actions/workflows/ci.yml)

An open-source companion to [EigenScope](https://eigenscope.guardianai.network/) for AI application developers, model providers and enterprise AI platform teams. Run industry scenarios, watch real simulator telemetry, connect the official SDK to your deployment, and validate model-runtime integration and inference latency.

[Explore EigenScope](https://eigenscope.guardianai.network/) · [All 25 Production Kits](https://eigenscope.guardianai.network/integrations) · [Package Registry](https://eigenscope.guardianai.network/registry) · [Application guide](https://eigenscope.guardianai.network/guide/coding) · [Model platforms](https://eigenscope.guardianai.network/guide/model-platforms) · [Live SDK/API setup](docs/live-testing.md) · [Contributing](CONTRIBUTING.md)

## Start here

| Your next step | Where to go |
| --- | --- |
| Understand EigenScope and its use cases | Open the [workbench](https://eigenscope.guardianai.network/) and [product guide](https://eigenscope.guardianai.network/guide/agent-firewall) |
| Try the examples without an account or API key | [Run the local lab](#run-the-local-lab) and open its dashboard |
| Evaluate an SDK integration with your service | [Connect to EigenScope](#connect-to-eigenscope) using your authorized API access |
| Test automatic model profiles and inference latency | Follow the [model integration guide](docs/model-integration.md) with your checkpoints and SDK connector |
| Discuss a tailored deployment or industry pilot | Visit [Sponsored R&D](https://eigenscope.guardianai.network/sponsored-rd) or [contact Guardian AI](https://guardianai.network/contact) |

## Walkthrough Video (24 min)

Watch the full EigenScope enterprise security walkthrough — including Snowflake Snowsight SQL & Cortex Search RAG, Ignition 8.1 SCADA & Sparkplug B UNS, VS Code & Antigravity Plugin CLI, Chrome & Edge extensions, Word Online, Google Docs, FinTech M&A wire gating, Healthcare HIPAA multimodal, [all 11 Integration Lab scenarios (11:21)](https://www.youtube.com/watch?v=ut1hO0b-4K0&t=681s), AMD SEV-SNP silicon attestation, and zero-egress VPC sidecar verification:

- **Full Walkthrough:** https://www.youtube.com/watch?v=ut1hO0b-4K0
- **Security & Verification Portal:** https://eigenscope.guardianai.network/security

## Run the local lab

Install [Git](https://git-scm.com/downloads) and [uv](https://docs.astral.sh/uv/getting-started/installation/), then run these commands in a terminal:

```sh
git clone https://github.com/LuckyOkoedion/eigenscope-integration-lab.git
cd eigenscope-integration-lab
uv sync --locked --all-extras
uv run --frozen eigenscope-lab doctor
uv run --frozen eigenscope-lab serve
```

Open **http://127.0.0.1:8765**. Select a scenario, choose **Run**, and inspect its measurements and checks. Robotics shows movement, sensing and safety stops; Telecom shows queues and throughput; Oil & Gas shows receiver pressure, reviewed proposals and shutdown; the provider, MCP and coding views follow their actual protocol or process checkpoints. Switch between light and dark themes, stop a run, or download its completed JSON result. See the [dashboard guide](docs/visualization.md).

**Local scenarios and the default dashboard need no EigenScope account, API key or hosted credits.** Installation downloads the pinned packages; these scenarios then run locally. Start with `eigenscope-lab serve --live` only when you want browser runs to execute against a configured EigenScope service.

Python 3.12 is selected automatically. Python 3.11–3.13 are the initial CI targets. The default scenarios need no Docker daemon, GPU, radio hardware or physical robot. Git is used for the coding workflow. The lab pins only the verified latest SDK releases (`eigenscope-sdk==0.2.19`, `@eigenscope/sdk@0.2.19`, `@eigenscope/orthocore-wasm@0.2.19`); [SDK versions and provenance](docs/sdk-snapshots.md) document the current release checksums and verified client versions.

![Live telecom queue and throughput observations](docs/verification/dashboard-telecom-light.jpg)

To run every local scenario from the terminal and save its results:

```sh
uv run --frozen eigenscope-lab run all --output results/local.json
```

## Choose a scenario

Run these commands from the repository directory. Each guide explains the setup, expected observations and integration boundary.

| Scenario | What executes | Command |
| --- | --- | --- |
| [Model provider](docs/scenarios/provider.md) | Official OpenAI client, local HTTP/SSE server, streaming and error controls | `uv run --frozen eigenscope-lab run provider` |
| [Coding workflow](docs/scenarios/coding.md) | Temporary Git repository/worktree and executable code checks | `uv run --frozen eigenscope-lab run coding` |
| [MCP tools](docs/scenarios/tools.md) | Official MCP SDK, subprocess transport, ServiceNow ITSM work-note gate & adversarial output | `uv run --frozen eigenscope-lab run tools` |
| [Telecom](docs/scenarios/telecom.md) | SimPy UE traffic, radio-resource budgets, O-RAN R1 rApp / GSMA CAMARA loopback & fairness | `uv run --frozen eigenscope-lab run telecom` |
| [Robotics](docs/scenarios/robotics.md) | MuJoCo physics, navigation, sensing, ROS 2 / NVIDIA NIM `SAFE_HOLD` gate | `uv run --frozen eigenscope-lab run robotics` |
| [Oil & Gas](docs/scenarios/oil-gas.md) | CoolProp methane, SciPy receiver, OPC UA SignAndEncrypt, MQTT Sparkplug B UNS & PI/CDF gate | `uv run --frozen eigenscope-lab run oil-gas` |
| [Healthcare](docs/scenarios/healthcare.md) | SciPy two-compartment IV PK, FHIR R4 `MedicationRequest` & SMART on FHIR v2 PKCE gate | `uv run --frozen eigenscope-lab run healthcare` |
| [Finance & data](docs/scenarios/finance.md) | SQLite SQL UDF (`eigenscope_protect_row`), Decimal ledger balance & dual-control gate | `uv run --frozen eigenscope-lab run finance` |
| [Multimodal](docs/scenarios/multimodal.md) | In-memory PCM16 WAV, CRC-32 PNG and RGBA OCVC container validation, span masking and SHA-256 round-trip | `uv run --frozen eigenscope-lab run multimodal` |
| [RAG defense](docs/scenarios/rag.md) | NumPy/SciPy subspace & BM25/RRF/MMR retrieval, SIR poison quarantine, 6-retriever nDCG@5 and citation gate | `uv run --frozen eigenscope-lab run rag` |
| [Legal & deal rooms](docs/scenarios/legal.md) | Source-vs-observed M&A terms, loopback matter DMS isolation and read-only action authorization | `uv run --frozen eigenscope-lab run legal` |

Pair the lab examples with EigenScope's product blueprints: [coding agents](https://eigenscope.guardianai.network/guide/coding), [tool-result protection](https://eigenscope.guardianai.network/guide/tool-results), [RAG retrieval defense](https://eigenscope.guardianai.network/rag), [telecom](https://eigenscope.guardianai.network/guide/telecom), [robotics](https://eigenscope.guardianai.network/guide/robotics), [Oil & Gas](https://eigenscope.guardianai.network/guide/oil-gas), [healthcare](https://eigenscope.guardianai.network/guide/healthcare), [finance & data](https://eigenscope.guardianai.network/guide/finance), [legal](https://eigenscope.guardianai.network/guide/legal), and [model platforms](https://eigenscope.guardianai.network/guide/model-platforms).

The local lab exercises the external systems around EigenScope. Its `live` command separately calls the genuine SDK and configured service, then compares the observed results with the scenario's stated expectations. Read [architecture and fidelity](docs/architecture.md) for the exact components used in each tier.

For optional isolated external container stacks before production rollout:
- **Native 5G core & RAN:** [Open5GS + UERANSIM tier](infra/telecom/README.md) running NGAP/NAS registration and GTP-U traffic on a suitable Linux Docker host.
- **Industrial SCADA & Sparkplug B:** [Ignition 8.1 Trial + Mosquitto MQTT tier](infra/ignition/README.md) with Ignition's built-in Programmable Device Simulator (`127.0.0.1` loopback only).

## From integration lab to production distribution clients

Every workflow in this lab maps directly to production EigenScope client kits and packages under strict `decompose -> customer provider call -> rehydrate -> scrub` ownership (browse all 25 downloadable kits / 24 store listings on [EigenScope Integrations](https://eigenscope.guardianai.network/integrations) or the [Package Registry](https://eigenscope.guardianai.network/registry)):

| Usage path | Local lab scenario | Production distribution clients & downloadable kits | Product guide |
| --- | --- | --- | --- |
| **Coding Agents & Enterprise IDEs** | `run coding` | [Antigravity Plugin `v0.2.19`](https://eigenscope.guardianai.network/downloads/kits/antigravity-plugin.zip) · [VS Code & Pi v0.2.19 (CoT Explorer + `@eigenscope/pi-firewall@0.2.19`)](https://eigenscope.guardianai.network/downloads/kits/vscode-pi-extension.zip) · [JetBrains IDE v0.2.19 + MCP Registry](https://eigenscope.guardianai.network/downloads/kits/jetbrains-servicenow-mcp-kit.zip) · [Meta Muse & Muse Code (`meta-muse-kit`)](https://eigenscope.guardianai.network/downloads/kits/meta-muse-kit.zip) · [IDE Fleet / MDM (`@eigenscope/init@0.2.19`)](https://eigenscope.guardianai.network/downloads/kits/ide-fleet-pack.zip) | [Coding guide](https://eigenscope.guardianai.network/guide/coding) |
| **MCP Tools, ServiceNow & Automation** | `run tools` | [`@eigenscope/mcp-server@0.2.19` & `n8n-nodes-eigenscope@0.2.22` Kit](https://eigenscope.guardianai.network/downloads/kits/tool-mcp-automation-kit.zip) · [Meta Muse Custom Connector & Hooks (`meta-muse-kit`)](https://eigenscope.guardianai.network/downloads/kits/meta-muse-kit.zip) · [ServiceNow Scoped ITSM & JetBrains Kit](https://eigenscope.guardianai.network/downloads/kits/jetbrains-servicenow-mcp-kit.zip) | [Tool defense guide](https://eigenscope.guardianai.network/guide/tool-results) |
| **Financial Services, Snowflake & Databricks** | `run finance` | [Snowflake External Access, Databricks PySpark & Wire/KYC Kit](https://eigenscope.guardianai.network/downloads/kits/finance-banking-kit.zip) · [Java 17 (`0.2.19`) & C#/.NET 8 (`0.2.19`) SDKs](https://eigenscope.guardianai.network/downloads/kits/enterprise-sdks-java-dotnet-kit.zip) | [Finance guide](https://eigenscope.guardianai.network/guide/finance) |
| **Oil, Gas & Process OT DMZ** | `run oil-gas` + [`infra/ignition/`](infra/ignition/README.md) | [Ignition 8.1 (`.modl` `0.2.19`) & Sparkplug B UNS Kit](https://eigenscope.guardianai.network/downloads/kits/ignition-scada-uns-kit.zip) · [Cognite CDF & AVEVA PI Kit](https://eigenscope.guardianai.network/downloads/kits/industrial-historian-cdf-pi-kit.zip) · [Purdue L3.5 Air-Gapped OT DMZ Kit](https://eigenscope.guardianai.network/downloads/kits/oil-gas-ot-dmz-kit.zip) | [Oil & Gas guide](https://eigenscope.guardianai.network/guide/oil-gas) |
| **Healthcare & Clinical EHR** | `run healthcare` · `run multimodal` | [SMART on FHIR v2 EHR App (`0.2.19`)](https://eigenscope.guardianai.network/downloads/kits/healthcare-smart-on-fhir-kit.zip) · [HIPAA VPC Helm/Terraform & FHIR/DICOM/Audio Workers (`0.2.19`)](https://eigenscope.guardianai.network/downloads/kits/healthcare-vpc-kit.zip) · [Browser Shield (`0.2.19`)](https://eigenscope.guardianai.network/downloads/kits/browser-extension.zip) | [Healthcare guide](https://eigenscope.guardianai.network/guide/healthcare) |
| **Legal, Cloud DMS, Office & Browsers** | `run legal` | [iManage Work v2, NetDocuments & VDR Kit](https://eigenscope.guardianai.network/downloads/kits/legal-imanage-netdocuments-kit.zip) · [M365 Unified Add-in (`1.0.219`)](https://eigenscope.guardianai.network/downloads/kits/m365-unified-addin.zip) · [Word Add-in (`1.0.219.0`)](https://eigenscope.guardianai.network/downloads/kits/word-addin-m365.zip) · [Google Workspace Add-on (`0.2.19`)](https://eigenscope.guardianai.network/downloads/kits/google-workspace-addon.zip) · [Chrome/Edge/Firefox/Safari Extension (`0.2.19`)](https://eigenscope.guardianai.network/downloads/kits/browser-extension.zip) · [Legal Deal Room Kit](https://eigenscope.guardianai.network/downloads/kits/legal-dealroom-kit.zip) | [Legal guide](https://eigenscope.guardianai.network/guide/legal) |
| **Robotics & Physical AI** | `run robotics` | [ROS 2 Humble/Jazzy + SROS2 Fleet Kit (`0.2.19`)](https://eigenscope.guardianai.network/downloads/kits/robotics-ros2-fleet-kit.zip) · [NVIDIA Isaac ROS / NIM Guardrail & Isaac Sim Kit (`0.2.19`)](https://eigenscope.guardianai.network/downloads/kits/nvidia-isaac-nim-kit.zip) | [Robotics guide](https://eigenscope.guardianai.network/guide/robotics) |
| **5G-Advanced / 6G Telecom & O-RAN** | `run telecom` + [`infra/telecom/`](infra/telecom/README.md) | [O-RAN Non-RT RIC rApp (EIAP/SMO) & GSMA CAMARA Kit (`0.2.19`)](https://eigenscope.guardianai.network/downloads/kits/telecom-oran-rapp-camara-kit.zip) · [O-RAN MEC OpenShift / Near-RT RIC xApp Kit (`0.2.19`)](https://eigenscope.guardianai.network/downloads/kits/telecom-oran-mec-kit.zip) | [Telecom guide](https://eigenscope.guardianai.network/guide/telecom) |
| **RAG & Enterprise Knowledge** | `run rag` | [RAG Production Retrieval Defense Gate Kit](https://eigenscope.guardianai.network/downloads/kits/rag-production-gate-kit.zip) (12 native pipeline clients: `langchain-eigenscope==0.2.19`, `@eigenscope/langchain@0.2.19`, `llama-index-postprocessor-eigenscope==0.2.19`, `eigenscope-haystack==0.2.19`, `eigenscope-spring-ai-rag:0.2.19`, `EigenScope.SemanticKernel` `0.2.19`, `eigenscope-dify-plugin` `0.2.19`, `n8n-nodes-eigenscope@0.2.22`, AWS Bedrock KB `0.2.19`, Azure AI Search + Copilot Studio `0.2.19`, Databricks & Snowflake `0.2.19`) · [M365 Unified `1.0.219`](https://eigenscope.guardianai.network/downloads/kits/m365-unified-addin.zip) · [Google Workspace `0.2.19`](https://eigenscope.guardianai.network/downloads/kits/google-workspace-addon.zip) | [RAG defense](https://eigenscope.guardianai.network/rag) |
| **Model Serving & Polyglot SDKs** | `run provider` · `models` | [vLLM, Ray Serve & PyTorch CI Kit (`0.2.19`)](https://eigenscope.guardianai.network/downloads/kits/model-platforms-serving-kit.zip) · [Java 17 (Maven `0.2.19`) & C#/.NET 8 (NuGet `0.2.19`) SDK Kit](https://eigenscope.guardianai.network/downloads/kits/enterprise-sdks-java-dotnet-kit.zip) · PyPI `eigenscope-sdk==0.2.19` · npm `@eigenscope/sdk@0.2.19` & `@eigenscope/orthocore-wasm@0.2.19` | [Model platforms](https://eigenscope.guardianai.network/guide/model-platforms) |

## Connect to EigenScope

When you are ready to test the hosted service or your own sidecar:

1. Open [EigenScope Integrations](https://eigenscope.guardianai.network/integrations) for product-side SDK setup and API-access controls. The [official package registry](https://eigenscope.guardianai.network/registry) lists the vendor distributions. For deployment-specific access or a tailored pilot, use [Sponsored R&D](https://eigenscope.guardianai.network/sponsored-rd).
2. Follow the lab's [live SDK/API setup](docs/live-testing.md). Set `ORTHOCORE_API_KEY` through your shell or secret manager and choose the service origin you are authorized to test.
3. Run a selected case or the full synthetic workflow set:

```sh
export ORTHOCORE_BASE_URL=https://eigenscope.guardianai.network
# Set ORTHOCORE_API_KEY securely in your environment.
uv run --frozen eigenscope-lab live --case healthcare --output results/healthcare-live.json
uv run --frozen eigenscope-lab live --case multimodal --output results/multimodal-live.json
uv run --frozen eigenscope-lab live --output results/live.json
```

Live testing submits the lab's published synthetic cases. It checks outbound content, task constraints, restoration and owned-mapping cleanup through the actual SDK/API. Local provider and industry components supply repeatable external behavior. Reports identify their versions and measurement boundaries. Keep credentials out of source files and result attachments.

TypeScript users can follow the [TypeScript quickstart](typescript/README.md), which includes installation, tests, explicit credential binding and the live command.

For exact-answer and automatic privacy coverage beyond the sample workflows, run the [zero-tag privacy challenge group](docs/live-testing.md#automatic-zero-tag-privacy-challenges). Its natural prompts require automatic sensitive-value removal while retaining the public task:

```sh
uv run --frozen eigenscope-lab live --case challenges --output results/challenges.json
```

## Standalone CLI & Live Enclave Verification

For standalone terminal verification outside the lab's frozen `uv.lock` runner (which remains pinned at `eigenscope-sdk==0.2.19` for reproducible locked scenario runs), install **`eigenscope-sdk==0.2.24`** directly from PyPI:

```sh
pip install --upgrade "eigenscope-sdk==0.2.24"

# Verify AMD SEV-SNP silicon hardware attestation and Ed25519 snapshot signatures
eigenscope verify-enclave --endpoint https://eigenscope.guardianai.network --full-7stage --json

# Zero-egress decompose + vault receipt check (`REVOKED_SCRUBBED` on rehydrate/revoke)
eigenscope protect --text "Operator Jane Doe ssn 123-45-6789" --dry-run
```

For Ignition / OT Sparkplug B UNS inspection, use `sparkplug_uns_bridge.py` CLI flags (`--topic`, `--sample`, `--payload-json`, `--verify-receipt`, `--json`). See [Live Testing](docs/live-testing.md#standalone-cli--live-enclave-verification) for full examples.

## Validate model-runtime integration

For teams operating their own models, the [model matrix runner](docs/model-integration.md) exercises real causal-model inference, automatic profile preparation and reuse through the SDK connector, and baseline versus integrated generation latency. Use natural prompts to evaluate sensitive-value removal, public-value preservation and output structure alongside independent activation checks and p50/p95/p99 measurements.

Follow the guide to install the separate model environment, run the local GPT-2/Llama engine checks, and connect your actual models with the official `eigenscope_sdk.lab_connector:connect` adapter. Your application uses the same SDK's `connect_model(model)` entry point after the operator prepares its protected runtime. Model-inference dependencies stay out of the normal industry-scenario setup; private profiles stay in your protected runtime or private cache.

The [model-platform guide](https://eigenscope.guardianai.network/guide/model-platforms), [integration setup](https://eigenscope.guardianai.network/integrations#model-connection) and [Circuit Microscope](https://eigenscope.guardianai.network/circuits) connect the application, runtime and inspection paths. [Provider engineering](https://eigenscope.guardianai.network/sponsored-rd?vertical=MODEL_PROVIDERS_ENTERPRISE_AI&usecase=model-platforms) covers additional architectures, custom checkpoints, inference engines, hardware, private deployments and OEM integration.

## Read the results

Commands emit versioned JSON containing individual checks, dependency versions, seeds and measurements. Exit codes are **0 PASS**, **1 FAIL**, **2 BLOCKED/configuration**, and **3 test-runner ERROR**.

- **PASS:** the reported expectations passed for that scenario and environment.
- **FAIL:** inspect the named check and compare the observed behavior with its documented expectation.
- **BLOCKED:** resolve the missing dependency, configuration or runtime prerequisite, then rerun.
- **ERROR:** investigate the lab execution problem before interpreting the result as product behavior.

Physics time, simulated network latency, local provider time and hosted SDK wall time have separate meanings. The [live protocol](docs/live-testing.md) defines those boundaries. [Release verification](docs/verification.md) records supported platforms, executed checks and example results, including the optional native 5G tier.

Your generated files remain in the ignored `results/` directory. Review a report before sharing it and use synthetic reproductions for public issue reports.

## If you get stuck

| Situation | Next action |
| --- | --- |
| A package or prerequisite is missing | Run `uv sync --locked --all-extras`, then `uv run --frozen eigenscope-lab doctor` |
| Port 8765 is already in use | Run `uv run --frozen eigenscope-lab serve --port 8766` and open `http://127.0.0.1:8766` |
| An Intel macOS dependency needs Rust/OpenSSL build tools | Use the container option below, or install the required build tools and repeat setup |
| Live tests cannot start | Check the selected service origin and authorized API-key environment setup in the [live guide](docs/live-testing.md) |
| Native 5G setup fails | Follow the dedicated [Linux prerequisites and troubleshooting](infra/telecom/README.md) |

For a lab bug or proposed scenario, [open a GitHub issue](https://github.com/LuckyOkoedion/eigenscope-integration-lab/issues) with the command, platform, versions and sanitized result. For service access, deployment or partnership questions, [contact Guardian AI](https://guardianai.network/contact). Report vulnerabilities through the private process in [SECURITY.md](SECURITY.md).

## Container option

With a running Docker daemon, start the packaged dashboard from the repository directory:

```sh
docker compose up --build
# Colima users: docker --context colima compose up --build
```

Open **http://127.0.0.1:8765**. Stop it with `docker compose down` using the same Docker context. The container runs as a non-root user with a read-only filesystem, bounded temporary storage and a port published on host loopback. The optional native 5G stack has its own separate commands.

## Contribute

AI coding agents should start with [AGENTS.md](AGENTS.md). Read [CONTRIBUTING.md](CONTRIBUTING.md) to add an industry adapter, improve a scenario or contribute an adversarial regression case. The development checks are:

```sh
uv sync --locked --all-extras
uv run --frozen ruff check .
uv run --frozen ruff format --check .
uv run --frozen pytest
uv build
```

Dependencies retain their upstream licenses. See [third-party tools](THIRD_PARTY_NOTICES.md) and the lab's [Apache-2.0 license](LICENSE).
