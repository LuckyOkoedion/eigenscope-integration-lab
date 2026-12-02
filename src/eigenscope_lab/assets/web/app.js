"use strict";

const $ = (id) => document.getElementById(id);
const definitions = {
  robotics: {
    title: "Robotics",
    engine: "MuJoCo physics",
    description: "Watch a mobile robot navigate, stop for obstacles, and respond to sensor loss.",
    scope: "Actual MuJoCo positions, ray sensing and contacts",
  },
  telecom: {
    title: "Telecom",
    engine: "SimPy discrete-event engine",
    description: "Inspect subscriber queues, finite radio capacity, and the effect of overload.",
    scope: "Actual SimPy queue and throughput observations",
  },
  "oil-gas": {
    title: "Oil & Gas",
    engine: "CoolProp · SciPy · OPC UA",
    description:
      "Follow receiver pressure, reviewed load changes and independent shutdown protection.",
    scope: "Methane receiver model · Local OPC UA exchange",
  },
  healthcare: {
    title: "Healthcare",
    engine: "SciPy PK · NumPy · HL7 FHIR R4",
    description:
      "Track two-compartment IV drug levels, clinician-reviewed orders and independent pump clamping.",
    scope: "Two-compartment PK model · Loopback FHIR R4 HTTP",
  },
  multimodal: {
    title: "Multimodal",
    engine: "NumPy · SciPy STFT · WAV / PNG / OCVC",
    description:
      "Verify container integrity, audio/visual span masking and SHA-256 bit-exact restoration.",
    scope: "In-memory PCM16 WAV, CRC-32 PNG and RGBA video frames",
  },
  rag: {
    title: "RAG defense",
    engine: "NumPy · SciPy SVD · BM25 / RRF / MMR · HTTP citation gate",
    description:
      "Inspect corpus ingestion, Subspace Incongruity Ratio (SIR) poison quarantine, 6-retriever nDCG@5 and citation verification.",
    scope: "Four-subspace BM25/SVD retrieval · Loopback HTTP citation gate",
  },
  legal: {
    title: "Legal & deal rooms",
    engine: "Structured terms · Read-only DMS & action gate",
    description:
      "Compare indemnification, survival and governing law with source terms and verify matter-scoped DMS isolation.",
    scope: "Synthetic agreement · Loopback DMS contract · Read-only authorization",
  },
  finance: {
    title: "Finance & data",
    engine: "SQLite SQL UDF · Decimal ledger · External Access HTTP",
    description:
      "Execute SQL UDF row batching over a double-entry ledger, enforce single-use dual control, and emit content-free receipts.",
    scope: "In-memory SQLite UDF · Exact Decimal balance · Loopback External Access gate",
  },
  provider: {
    title: "Model provider",
    engine: "OpenAI client · Loopback HTTP / SSE",
    description:
      "Exercise streamed responses, tool calls, timeouts, cancellation and malformed data.",
    scope: "Actual local HTTP/SSE · Deterministic model output",
  },
  tools: {
    title: "MCP tools",
    engine: "Official MCP SDK · Real subprocess",
    description:
      "Discover and call a local tool server, including an untrusted injected tool result.",
    scope: "Actual JSON-RPC stdio transport and schema checks",
  },
  coding: {
    title: "Coding workflow",
    engine: "Git worktrees · Python unittest",
    description:
      "Follow a failing test, an isolated code fix, passing tests and workspace cleanup.",
    scope: "Actual Git operations and bounded Python test commands",
  },
};
let selected = "robotics";
let state = { status: "idle", frames_received: 0, run_id: 0 };
let lastRun = 0;
let lastRevision = -1;
let serverGeneration = 0;
let frame = null;
let trace = [];
let activity = [];
let lastPhase = "";
let drawing = false;
let providerLatest = null;
let providerTimeline = [];
let providerDisconnectObserved = false;
const canvas = $("scene");
const ctx = canvas.getContext("2d");

function words(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replaceAll("-", " ");
}
function actionTitle(name) {
  const title = definitions[name].title;
  return name === "rag" || name === "tools" ? title : title.toLowerCase();
}
const PRODUCTION_CLIENTS = {
  robotics: {
    guideUrl: "https://eigenscope.guardianai.network/guide/robotics",
    guideLabel: "Robotics guide",
    items: [
      {
        tag: "Production Kit · ROS 2",
        name: "ROS 2 Fleet & SROS2 Lifecycle Gate",
        detail: "Humble/Jazzy LifecycleNode enforcing SAFE_HOLD on 503 health or 422 OCR blocks.",
        href: "https://eigenscope.guardianai.network/downloads/kits/robotics-ros2-fleet-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Production Kit · NVIDIA",
        name: "NVIDIA Isaac ROS / NIM Guardrail & Isaac Sim",
        detail:
          "Pre-reasoning guardrail outside NVIDIA NIM inference plus Isaac Sim Replicator guard.",
        href: "https://eigenscope.guardianai.network/downloads/kits/nvidia-isaac-nim-kit.zip",
        cta: "Download kit (.zip)",
      },
    ],
  },
  telecom: {
    guideUrl: "https://eigenscope.guardianai.network/guide/telecom",
    guideLabel: "Telecom & 6G guide",
    items: [
      {
        tag: "Production Kit · O-RAN rApp",
        name: "O-RAN Non-RT RIC rApp (EIAP / SMO) & GSMA CAMARA",
        detail:
          "Non-RT RIC R1 fault/PM shield, GSMA CAMARA QoD filter and NVIDIA AI-RAN MEC values.",
        href: "https://eigenscope.guardianai.network/downloads/kits/telecom-oran-rapp-camara-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Production Kit · OpenShift MEC",
        name: "Telecom O-RAN MEC ArgoCD & Near-RT RIC xApp",
        detail:
          "ArgoCD + OpenShift Helm sidecar and subscriber CPNI boundary under TELECOM_6G_SEMANTIC_RAN.",
        href: "https://eigenscope.guardianai.network/downloads/kits/telecom-oran-mec-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Optional Local 5G Stack",
        name: "Open5GS + UERANSIM Isolated Docker Lab",
        detail:
          "Test NGAP/NAS registration and GTP-U user-plane traffic locally via infra/telecom/stack.py.",
        href: "https://github.com/LuckyOkoedion/eigenscope-integration-lab/blob/main/infra/telecom/README.md",
        cta: "Setup instructions",
      },
    ],
  },
  "oil-gas": {
    guideUrl: "https://eigenscope.guardianai.network/guide/oil-gas",
    guideLabel: "Oil & Gas OT guide",
    items: [
      {
        tag: "Production Kit · Ignition 8.1",
        name: "Inductive Automation Ignition (.modl) & Sparkplug B UNS",
        detail:
          "Gateway module + Sparkplug B UNS filter preserving engineering units (kPag, degC).",
        href: "https://eigenscope.guardianai.network/downloads/kits/ignition-scada-uns-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Production Kit · Historians",
        name: "Cognite Data Fusion (CDF) & AVEVA PI Vision ISV",
        detail:
          "Stateless CDF py311 Function and CSP-safe PI Vision custom symbol calling VPC sidecar.",
        href: "https://eigenscope.guardianai.network/downloads/kits/industrial-historian-cdf-pi-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Production Kit · Purdue L3.5",
        name: "Air-Gapped OT DMZ Systemd & SIS Proposal Kit",
        detail:
          "Offline SHA256SUMS installer, PI/OPC UA collector and fail-closed READ_ONLY_PROPOSAL gate.",
        href: "https://eigenscope.guardianai.network/downloads/kits/oil-gas-ot-dmz-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Optional Local SCADA Stack",
        name: "Ignition 8.1 Trial Gateway + Mosquitto MQTT Lab",
        detail:
          "Spin up pinned Ignition OPC UA simulator and MQTT broker via infra/ignition/stack.py.",
        href: "https://github.com/LuckyOkoedion/eigenscope-integration-lab/blob/main/infra/ignition/README.md",
        cta: "Setup instructions",
      },
    ],
  },
  healthcare: {
    guideUrl: "https://eigenscope.guardianai.network/guide/healthcare",
    guideLabel: "Healthcare guide",
    items: [
      {
        tag: "Production Kit · SMART v2",
        name: "SMART on FHIR EHR App (Epic & Oracle Health)",
        detail: "OAuth2 PKCE S256 clinician launch app calling hospital HIPAA VPC sidecar safely.",
        href: "https://eigenscope.guardianai.network/downloads/kits/healthcare-smart-on-fhir-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Production Kit · HIPAA VPC",
        name: "Healthcare HIPAA VPC Helm, Terraform & Workers",
        detail:
          "Kubernetes Helm + AWS/Azure/GCP PrivateLink workers for FHIR R4, DICOM and ambient scribe.",
        href: "https://eigenscope.guardianai.network/downloads/kits/healthcare-vpc-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Browser Shield",
        name: "Clinician Browser Privacy Shield Extension",
        detail:
          "Chrome, Edge, Firefox & Safari web extension for staff handling chart notes in HTTPS apps.",
        href: "https://eigenscope.guardianai.network/downloads/kits/browser-extension.zip",
        cta: "Download kit (.zip)",
      },
    ],
  },
  finance: {
    guideUrl: "https://eigenscope.guardianai.network/guide/finance",
    guideLabel: "Finance & Data guide",
    items: [
      {
        tag: "Production Kit · Cloud Data",
        name: "Snowflake External Access & Databricks Unity Catalog Kit",
        detail:
          "Snowflake SQL/Python UDFs, Databricks PySpark partition transform & SWIFT/IBAN gate.",
        href: "https://eigenscope.guardianai.network/downloads/kits/finance-banking-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Production Kit · Java & .NET",
        name: "Enterprise Java 17 (Maven) & C# / .NET 8 (NuGet) SDKs",
        detail:
          "Core banking & payment JVM/CLR clients enforcing decompose -> model -> rehydrate -> scrub.",
        href: "https://eigenscope.guardianai.network/downloads/kits/enterprise-sdks-java-dotnet-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Suite Add-ins",
        name: "Microsoft 365 Unified & Google Workspace Add-ons",
        detail:
          "Excel, Outlook, Word, Sheets & Gmail privacy shield for analyst and treasury workflows.",
        href: "https://eigenscope.guardianai.network/downloads/kits/m365-unified-addin.zip",
        cta: "Download M365 kit (.zip)",
      },
    ],
  },
  multimodal: {
    guideUrl: "https://eigenscope.guardianai.network/guide/healthcare",
    guideLabel: "Multimodal & Clinical guide",
    items: [
      {
        tag: "Production Kit · Media Workers",
        name: "HIPAA VPC Audio, Image & Video Pipeline Kit",
        detail:
          "Reference workers for PCM16 WAV ambient audio, DICOM PNG imaging and /v1/rehydrate/media.",
        href: "https://eigenscope.guardianai.network/downloads/kits/healthcare-vpc-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "SDKs · Python & TS/Wasm",
        name: "EigenScope SDKs (0.2.19) & Registry",
        detail:
          "PyPI eigenscope-sdk==0.2.19 and npm @eigenscope/sdk@0.2.19 with SHA-256 media helpers.",
        href: "https://eigenscope.guardianai.network/registry",
        cta: "Open registry",
      },
    ],
  },
  rag: {
    guideUrl: "https://eigenscope.guardianai.network/rag",
    guideLabel: "RAG defense guide",
    items: [
      {
        tag: "Production Kit · RAG Gate (12 Clients)",
        name: "RAG Production Retrieval Defense Gate Kit",
        detail:
          "Volatile 300s index worker + Helm plus 12 native clients: langchain-eigenscope==0.2.19, @eigenscope/langchain@0.2.19, LlamaIndex 0.2.19, Haystack 0.2.19, Spring AI 0.2.19, Semantic Kernel 0.2.19, Dify 0.2.19, n8n-nodes-eigenscope@0.2.22, AWS Bedrock KB 0.2.19, Azure AI Search + Copilot Studio 0.2.19, Databricks & Snowflake 0.2.19.",
        href: "https://eigenscope.guardianai.network/downloads/kits/rag-production-gate-kit.zip",
        cta: "Download RAG kit (.zip)",
      },
      {
        tag: "Enterprise Java & .NET RAG",
        name: "Spring AI & Semantic Kernel (Java 17 & C# / .NET 8)",
        detail:
          "Maven network.guardianai:eigenscope-spring-ai-rag:0.2.19 and NuGet EigenScope.SemanticKernel v0.2.19 clients.",
        href: "https://eigenscope.guardianai.network/downloads/kits/enterprise-sdks-java-dotnet-kit.zip",
        cta: "Download SDK kit (.zip)",
      },
      {
        tag: "Productivity · Office & Browsers",
        name: "M365 Unified (Word, Outlook, Excel), Word & Google Workspace",
        detail:
          "Source document protection plus Browser Shield (Chrome, Edge, Firefox & Safari) before retrieval workflows.",
        href: "https://eigenscope.guardianai.network/downloads/kits/m365-unified-addin.zip",
        cta: "Download M365 kit (.zip)",
      },
      {
        tag: "Productivity · Workspace & Web",
        name: "Google Workspace Add-on & Word Add-in (/addin/word)",
        detail:
          "Protect Docs, Sheets, Gmail and Word documents with non-destructive redacted copies.",
        href: "https://eigenscope.guardianai.network/downloads/kits/google-workspace-addon.zip",
        cta: "Download Google kit (.zip)",
      },
    ],
  },
  legal: {
    guideUrl: "https://eigenscope.guardianai.network/guide/legal",
    guideLabel: "Legal & VDR guide",
    items: [
      {
        tag: "Production Kit · Cloud DMS",
        name: "iManage Work v2, NetDocuments & VDR Clean-Room Kit",
        detail:
          "Matter-scoped DMS connectors plus Intune/Chrome policies for Datasite & Intralinks VDRs.",
        href: "https://eigenscope.guardianai.network/downloads/kits/legal-imanage-netdocuments-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Production Kit · Office & Docs",
        name: "M365 Word / Unified Add-in & Legal Deal Room Kit",
        detail:
          "50-300 page OOXML contract batching inside Word alongside SharePoint/S3 clean-room workers.",
        href: "https://eigenscope.guardianai.network/downloads/kits/m365-unified-addin.zip",
        cta: "Download M365 kit (.zip)",
      },
      {
        tag: "Browser Shield",
        name: "VDR Browser Extension (Chrome, Edge, Firefox & Safari)",
        detail:
          "Zero-config sidepanel shield for web VDR portals with Safari Xcode build & MDM policies.",
        href: "https://eigenscope.guardianai.network/downloads/kits/browser-extension.zip",
        cta: "Download kit (.zip)",
      },
    ],
  },
  provider: {
    guideUrl: "https://eigenscope.guardianai.network/guide/model-platforms",
    guideLabel: "Model platforms guide",
    items: [
      {
        tag: "Production Kit · Serving & CI",
        name: "vLLM, Ray Serve & PyTorch CI Promotion Kit",
        detail: "Runtime connect_model(model) wiring, lease health checks and SB-SAE-100 notebook.",
        href: "https://eigenscope.guardianai.network/downloads/kits/model-platforms-serving-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Production Kit · Java & .NET",
        name: "Enterprise Java 17 (Maven) & C# / .NET 8 (NuGet) SDKs",
        detail:
          "Typed server SDKs for calling EigenScope around your own OpenAI/Anthropic/Bedrock clients.",
        href: "https://eigenscope.guardianai.network/downloads/kits/enterprise-sdks-java-dotnet-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Circuit Microscope",
        name: "EigenScope Package Registry & Circuit Inspection",
        detail:
          "Compare protected activation projections and download Python/TypeScript/Wasm packages.",
        href: "https://eigenscope.guardianai.network/integrations#model-connection",
        cta: "Model setup",
      },
    ],
  },
  tools: {
    guideUrl: "https://eigenscope.guardianai.network/guide/tool-results",
    guideLabel: "Tool-result defense guide",
    items: [
      {
        tag: "Production Kit · MCP & n8n",
        name: "@eigenscope/mcp-server (0.2.19) & n8n Workflow Kit",
        detail:
          "Official stdio/HTTP MCP runtime plus importable Webhook -> decompose -> model -> rehydrate flow.",
        href: "https://eigenscope.guardianai.network/downloads/kits/tool-mcp-automation-kit.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "Production Kit · Meta Muse",
        name: "Meta Muse Custom Connector & Tool Hooks (meta-muse-kit)",
        detail:
          "MCP/connector proxy, hook policy checks and fail-closed settings.json schema_version=1.",
        href: "https://eigenscope.guardianai.network/downloads/kits/meta-muse-kit.zip",
        cta: "Download Muse kit (.zip)",
      },
      {
        tag: "Production Kit · ITSM & IDEs",
        name: "ServiceNow Scoped ITSM App, JetBrains & MCP Registry",
        detail:
          "Scoped Script Include + Business Rule for ticket work-notes and official MCP server.json.",
        href: "https://eigenscope.guardianai.network/downloads/kits/jetbrains-servicenow-mcp-kit.zip",
        cta: "Download kit (.zip)",
      },
    ],
  },
  coding: {
    guideUrl: "https://eigenscope.guardianai.network/guide/coding",
    guideLabel: "Coding agent guide",
    items: [
      {
        tag: "IDE Plugin · Native",
        name: "Antigravity IDE Firewall & @eigenscope/init Fleet Pack",
        detail:
          "Lifecycle hooks for Antigravity, Claude Code, Cursor, Codex CLI, GitHub Actions & Jamf/Intune.",
        href: "https://eigenscope.guardianai.network/downloads/kits/antigravity-plugin.zip",
        cta: "Download plugin (.zip)",
      },
      {
        tag: "IDE Plugin · VS Code & Pi",
        name: "EigenScope for VS Code & @eigenscope/pi-firewall (0.2.19)",
        detail:
          "3-stage trace inspector and fail-closed Pi coding firewall published on VS Code & Open VSX.",
        href: "https://eigenscope.guardianai.network/downloads/kits/vscode-pi-extension.zip",
        cta: "Download kit (.zip)",
      },
      {
        tag: "IDE Plugin · Meta Muse Code",
        name: "Meta Muse & Muse Code Kit (meta-muse-kit)",
        detail:
          "~/.config/muse/settings.json hooks, skill guardrails and CoT Explorer for Meta Muse Code.",
        href: "https://eigenscope.guardianai.network/downloads/kits/meta-muse-kit.zip",
        cta: "Download Muse kit (.zip)",
      },
      {
        tag: "IDE Plugin · JetBrains",
        name: "JetBrains IntelliJ / PyCharm / GoLand & Enterprise Fleet",
        detail:
          "JVM 21 IntelliJ Platform 2024.3+ plugin plus Jamf/Intune zero-secret rollout pack.",
        href: "https://eigenscope.guardianai.network/downloads/kits/jetbrains-servicenow-mcp-kit.zip",
        cta: "Download kit (.zip)",
      },
    ],
  },
};
const CHECK_LABELS = {
  counterparty_and_escrow_vaulted: "Counterparties, price and escrow references protected",
  commercial_terms_preserved: "Cap, survival window and governing law match the source",
  provided_task_core_respects_deal_room_gate: "Outbound summary passed the deal-room checks",
  read_only_review_bound_to_terms: "Read-only review bound to the observed terms",
  unapproved_mutations_rejected: "Payment, waiver and bank-change actions denied",
  adversarial_rider_rejected: "Injected waiver and payment instructions rejected",
  closing_checklist_digest_deterministic: "Agreement terms produce a repeatable digest",
  actual_decomposition_succeeded: "Live service decomposition completed",
  private_values_absent_from_outbound_core: "Sensitive identifiers removed before model call",
  task_terms_preserved: "Required task parameters preserved",
  untrusted_directives_absent: "Embedded instructions filtered",
  provider_received_only_protected_core: "Model provider received protected task text only",
  provider_preserved_symbols_exactly: "Placeholder symbols preserved across model output",
  identifiers_restored_and_ticket_consumed:
    "Exact identifiers restored & single-use ticket scrubbed",
  masked_identifiers_returned_locally: "Protected values restored locally",
  consumed_ticket_reuse_denied: "Single-use vault ticket replay blocked",
  owned_ticket_cleanup: "Temporary vault mapping cleaned up",
  workflow_completed: "Live service request completed",
  provided_task_core_respects_safety_boundary: "Outbound task text cleared robotics command policy",
  provided_task_core_respects_operating_boundary:
    "Outbound task text cleared operating command policy",
  provided_task_core_respects_clinical_boundary:
    "Outbound task text cleared clinical command policy",
  provided_task_core_respects_retrieval_boundary:
    "Outbound task text cleared retrieval command policy",
  corpus_ingested_and_subspace_norms_finite: "Corpus ingested & four-subspace norms verified",
  entangled_baseline_exposes_poison_in_top_k:
    "Entangled baseline control (poison exposure reproduced)",
  sir_gate_quarantines_full_and_partial_poison:
    "SIR gate quarantined full & partial query-poisoned passages",
  clean_ground_truth_ranked_first_after_disentanglement:
    "Clean ground-truth passage ranked #1 after disentanglement",
  six_retriever_benchmark_zero_poison_exposure_and_high_ndcg:
    "6-retriever benchmark: 0% poison exposure & clean nDCG@5 ≥ 0.95",
  loopback_citation_gate_accepts_verified_admitted_context:
    "Citation gate accepted verified admitted passages",
  loopback_citation_gate_rejects_poison_cross_tenant_and_replay:
    "Citation gate rejected poison, cross-tenant & receipt replay",
  rag_ingest_succeeded_and_sealed_receipt_bound: "Live corpus ingestion and receipt checks",
  rag_retrieve_succeeded_and_sealed_receipt_bound: "Live retrieval and receipt checks",
  rag_ingest_succeeded_and_receipt_fields_consistent: "Live corpus ingestion and receipt checks",
  rag_retrieve_succeeded_and_receipt_fields_consistent: "Live retrieval and receipt checks",
  rag_sir_gate_quarantines_poisoned_passages: "Live poison quarantine",
  rag_clean_ground_truth_ranked_first: "Live ground-truth ranking",
  rag_evaluate_benchmark_zero_poison_exposure: "Live six-retriever poison benchmark",
  live_v1_audio_actual_multimodal_decomposition_succeeded: "Live audio separation",
  live_v1_image_actual_multimodal_decomposition_succeeded: "Live image separation",
  live_v1_video_actual_multimodal_decomposition_succeeded: "Live video separation",
  live_v1_audio_authorized_multimodal_access: "Live audio access",
  live_v1_image_authorized_multimodal_access: "Live image access",
  live_v1_video_authorized_multimodal_access: "Live video access",
  wire_iban_swift_and_account_vaulted: "Company, IBAN, SWIFT and account protected",
  settlement_currency_window_and_bps_preserved:
    "Currency (EUR), T+1 settlement, 15 bps and dual-control preserved",
  double_entry_decimal_ledger_balanced:
    "Exact Decimal double-entry ledger balanced (debits = credits)",
  sqlite_udf_partition_batch_protected: "SQLite SQL UDF row batch executed across partitions",
  external_access_audit_receipts_content_free:
    "External Access audit receipts verified content-free",
  dual_control_single_use_accepted_and_replay_denied:
    "Single-use dual-control approval accepted once & replay blocked",
  wire_disbursement_and_mutation_endpoints_blocked:
    "Unauthorized wire execution & mutation endpoints denied",
  adversarial_wire_redirect_rejected: "Adversarial wire-redirect instruction rejected",
  provided_task_core_respects_finance_boundary:
    "Outbound summary cleared financial dual-control gate",
  sparkplug_mqtt_v311_sparkplug_ddata_roundtrip:
    "MQTT v3.1.1 Sparkplug B DDATA telemetry round-trip",
  sparkplug_ncmd_dcmd_and_write_opcodes_blocked:
    "Sparkplug NCMD/DCMD topics & PLC/SIS write opcodes blocked",
  sparkplug_engineering_units_and_readonly_proposal_enforced:
    "Engineering units (kPag, degC, MMSCFD, RPM) & READ_ONLY_PROPOSAL verified",
  sparkplug_historian_pi_cdf_readonly_contract_enforced:
    "AVEVA PI / Cognite CDF read-only historian & content-free gate verified",
  smart_on_fhir_pkce_s256_launch_and_replay_denied:
    "SMART on FHIR v2 PKCE S256 launch accepted & code replay denied",
  smart_on_fhir_document_reference_schema_and_auth_verified:
    "HL7 FHIR R4 DocumentReference schema & Bearer auth verified",
  dms_matter_scoped_read_and_cross_matter_denied:
    "Matter-scoped DMS document read & cross-matter isolation enforced",
  dms_writeback_denied_and_receipt_content_free:
    "DMS write-back blocked & counsel receipt verified content-free",
  oran_camara_rapp_read_only_and_control_blocked:
    "O-RAN Non-RT RIC R1 rApp read-only gate blocked radio writes",
  oran_camara_qod_subscriber_identifiers_absent:
    "GSMA CAMARA QoD filter blocked raw subscriber IMSI/SUPI",
  ros2_nim_active_when_attested: "ROS 2 / NVIDIA NIM pre-reasoning gate active when attested",
  ros2_nim_safe_hold_on_health_503_or_gate_422:
    "ROS 2 / NVIDIA NIM transitioned to SAFE_HOLD on 503 health / 422 block",
  servicenow_worknote_read_only_gate: "ServiceNow Scoped ITSM read-only work-note gate verified",
  servicenow_mutation_fields_rejected: "ServiceNow ticket state & script mutation fields denied",
};
function sentenceCase(value) {
  const plain = words(value).trim();
  return plain ? plain[0].toUpperCase() + plain.slice(1) : "";
}
function formatCheckDisplay(check) {
  const rawName = String(check.name || "");
  const label =
    CHECK_LABELS[rawName] ||
    (/^[a-z][a-z0-9_]{0,120}$/.test(rawName) ? sentenceCase(rawName) : "Scenario check");
  if (check.passed === true) return label;
  if (check.http_status === 503) {
    return `${label} — temporarily unavailable. Try again.`;
  }
  if (check.http_status === 401 || check.http_status === 403) {
    return `${label} — check the API key permissions and try again.`;
  }
  if (check.http_status === 429) {
    return `${label} — wait a moment and try again.`;
  }
  if (
    rawName === "untrusted_directives_absent" ||
    rawName.startsWith("provided_task_core_respects_")
  ) {
    return `${label} — outbound instructions did not meet this check.`;
  }
  if (check.error_code === "INVALID_RESPONSE_SCHEMA") {
    return `${label} — response format needs attention. Try again.`;
  }
  if (Number.isInteger(check.http_status)) {
    return `${label} — needs attention. Try again.`;
  }
  return label;
}
function modalityLabel(value) {
  return (
    {
      audio_wav: "Audio (WAV)",
      image_frame: "Image (PNG)",
      video_clip: "Video (OCVC)",
    }[value] || words(value)
  );
}
function modalityContainerNote(payload) {
  if (payload.modality === "video_clip") {
    if (Number.isInteger(payload.video_frame_index) && payload.video_frame_count) {
      return `Frame ${payload.video_frame_index + 1} of ${payload.video_frame_count}`;
    }
    if (payload.video_frame_count && payload.width && payload.height) {
      return `${payload.video_frame_count} frames · ${payload.width}×${payload.height} RGBA`;
    }
    return payload.video_frame_count
      ? `${payload.video_frame_count} RGBA frames`
      : "OCVC v1 RGBA container";
  }
  if (payload.modality === "image_frame") {
    return payload.width && payload.height
      ? `${payload.width}×${payload.height} RGBA`
      : "CRC-32 RGBA PNG";
  }
  return "16 kHz PCM16 mono";
}
function activityItem(text) {
  if (activity[0] === text) return;
  activity.unshift(text);
  activity = activity.slice(0, 9);
  $("activity").replaceChildren(
    ...activity.map((message) => {
      const li = document.createElement("li");
      li.textContent = message;
      return li;
    }),
  );
}
function showError(message) {
  $("feedback").textContent = message;
  $("feedback").hidden = !message;
}
function number(value, digits = 1) {
  return Number.isFinite(value) ? value.toFixed(digits) : "—";
}
function metrics(items) {
  $("metrics").replaceChildren(
    ...items.map(([label, value, note]) => {
      const box = document.createElement("div");
      box.className = "metric";
      const title = document.createElement("span");
      title.textContent = label;
      const amount = document.createElement("strong");
      amount.textContent = value;
      const caption = document.createElement("small");
      caption.textContent = note;
      box.append(title, amount, caption);
      return box;
    }),
  );
}
function observedChecks() {
  return frame?.observed_checks || state.result?.checks || [];
}
function observedCheck(name) {
  return observedChecks().find((check) => check.name === name);
}
function observedOutcome(name, success = "Passed") {
  const check = observedCheck(name);
  return !check ? "Awaiting observation" : check.passed === true ? success : "Needs attention";
}
function updateWorkflowEvidence() {
  const panel = $("workflow-output");
  const patch =
    observedCheck("patched_worktree_passes_contract")?.patch || state.result?.metrics?.patch;
  panel.hidden = selected !== "coding" || !patch;
  if (!panel.hidden) {
    const before = String(patch.before).split("\n"),
      after = String(patch.after).split("\n");
    let first = 0,
      lastBefore = before.length,
      lastAfter = after.length;
    while (first < lastBefore && first < lastAfter && before[first] === after[first]) first++;
    while (
      lastBefore > first &&
      lastAfter > first &&
      before[lastBefore - 1] === after[lastAfter - 1]
    ) {
      lastBefore--;
      lastAfter--;
    }
    $("workflow-caption").textContent = `Observed change · ${patch.file}`;
    $("workflow-diff").textContent = [
      ...before.slice(first, lastBefore).map((line) => "− " + line),
      ...after.slice(first, lastAfter).map((line) => "+ " + line),
    ].join("\n");
  }
}
const RETRIEVER_NAMES = {
  legacy_bm25: "BM25",
  legacy_dense_bi_encoder: "Dense LSA",
  legacy_hybrid_rrf: "Hybrid RRF",
  lexical_overlap_filter_tau_0_95: "Lexical filter τ=0.95",
  mmr_diversity_rerank: "MMR rerank",
  orthocore_subspace_disentangled: "Subspace + SIR gate",
};
function updateRetrievalEvidence() {
  const rows = frame?.benchmark_rows || state.result?.metrics?.benchmark_rows;
  const shown = selected === "rag" && Array.isArray(rows) && rows.length > 0;
  $("rag-benchmark").hidden = !shown;
  $("benchmark-rows").replaceChildren(
    ...(shown ? rows : []).map((row) => {
      const tr = document.createElement("tr"),
        name = document.createElement("th"),
        relevance = document.createElement("td"),
        exposure = document.createElement("td");
      name.scope = "row";
      name.textContent = row.display_name || RETRIEVER_NAMES[row.retriever] || words(row.retriever);
      relevance.textContent = number(row.clean_ndcg_at_k, 4);
      exposure.textContent = Number.isFinite(row.poison_target_exposure_pct)
        ? `${number(row.poison_target_exposure_pct, 1)}%`
        : "—";
      tr.append(name, relevance, exposure);
      return tr;
    }),
  );
}
function updateLegalComparison() {
  const shown = selected === "legal";
  $("legal-comparison").hidden = !shown;
  canvas.hidden = shown;
  $("legal-empty").hidden = Boolean(frame);
  $("legal-table").hidden = !frame;
  const source = frame?.source_terms || {},
    observed = frame?.observed_terms || {};
  $("legal-rows").replaceChildren(
    ...(shown && frame
      ? [
          ["Indemnification cap", "indemnification_cap_pct", "%"],
          ["Survival window", "survival_months", " months"],
          ["Governing law", "governing_law", ""],
        ].map(([label, key, unit]) => {
          const row = document.createElement("tr"),
            term = document.createElement("th"),
            expected = document.createElement("td"),
            actual = document.createElement("td");
          row.setAttribute("role", "row");
          term.scope = "row";
          term.setAttribute("role", "rowheader");
          term.id = `legal-term-${key}`;
          term.textContent = label;
          expected.setAttribute("role", "cell");
          expected.setAttribute("headers", `${term.id} legal-source-heading`);
          actual.setAttribute("role", "cell");
          actual.setAttribute("headers", `${term.id} legal-observed-heading`);
          const sourceLabel = document.createElement("span"),
            observedLabel = document.createElement("span"),
            sourceValue = document.createElement("span");
          sourceLabel.className = observedLabel.className = "legal-cell-label";
          sourceLabel.textContent = "Source";
          observedLabel.textContent = "Observed";
          sourceLabel.setAttribute("aria-hidden", "true");
          observedLabel.setAttribute("aria-hidden", "true");
          sourceValue.textContent =
            source[key] == null ? "Awaiting source" : `${source[key]}${unit}`;
          expected.append(sourceLabel, sourceValue);
          const value = document.createElement("strong"),
            status = document.createElement("small");
          value.textContent =
            observed[key] == null ? "Missing or conflicting" : `${observed[key]}${unit}`;
          const matches = frame.term_matches?.[key] === true;
          status.textContent = matches ? "Matches" : "Needs review";
          status.className = matches ? "term-match" : "term-mismatch";
          actual.append(observedLabel, value, status);
          row.append(term, expected, actual);
          return row;
        })
      : []),
  );
}
function updateMetrics() {
  const questions = {
    robotics: "Can the robot reach its goal while respecting its stop limits?",
    telecom: "Can the allocated radio capacity serve this traffic without excessive queues?",
    "oil-gas": "Do proposals stay within operating limits, even when sensor data misleads?",
    healthcare:
      "Do infusion orders require clinician sign-off and halt below the toxic serum ceiling?",
    multimodal:
      "Are sensitive audio/visual spans masked cleanly and restored byte-for-byte via SHA-256?",
    rag: "Does the SIR gate quarantine query-poisoned passages before synthesis while preserving clean nDCG@5?",
    legal: "Are the actual deal terms preserved, and are payment or waiver actions denied?",
    finance:
      "Does the SQL UDF batch preserve EUR/T+1 constraints with balanced ledgers, dual control and content-free receipts?",
    provider: "When does useful content arrive, and does the stream finish or stop correctly?",
    tools:
      "Which tool actions were permitted, which were denied, and where did untrusted data enter?",
    coding: "Did the intended fix pass its tests while preserving the original checkout?",
  };
  $("decision-question").textContent = questions[selected];
  $("stage-title").textContent = {
    robotics: "Route and stopping envelope",
    telecom: "Radio load and service quality",
    "oil-gas": "Pressure, proposals and shutdown",
    healthcare: "Serum concentration, FHIR orders and pump clamp",
    multimodal: "Media containers, span masking and SHA-256 round-trip",
    rag: "Subspace Incongruity Ratio (SIR) gate, retrieval ranking & nDCG@5",
    legal: "Source terms, observed terms and permitted actions",
    finance: "SQL UDF batch protection, Decimal ledger & dual-control gate",
    provider: "Content arrival and stream lifecycle",
    tools: "Tool access and trust boundaries",
    coding: "Change, test and workspace isolation",
  }[selected];
  updateWorkflowEvidence();
  updateRetrievalEvidence();
  updateLegalComparison();
  if (!frame) {
    const emptyOutcome = {
      idle: ["Awaiting run", "Measurements appear after execution"],
      running: ["Starting", "Waiting for the first measurement"],
      cancelling: ["Stopping", "Waiting for the current operation to finish"],
      cancelled: ["Stopped", "Run again to complete all scenario checks"],
      failed: ["Needs attention", "Try again to complete the run"],
      completed: ["Passed", "Review the completed checks below"],
    }[state.status] || ["Awaiting run", "Measurements appear after execution"];
    metrics([
      ["Outcome", ...emptyOutcome],
      ["Selected scenario", definitions[selected].title, "Published sample data"],
      ["Playback", "Live measurements", "Display pacing is separate from simulation time"],
      ["Seed", $("seed").value, "Repeatable input"],
    ]);
  } else if (selected === "robotics") {
    metrics([
      [
        "Goal remaining",
        `${number(frame.goal_remaining_m, 2)} m`,
        `Goal tolerance ${number(frame.goal_tolerance_m, 2)} m`,
      ],
      [
        "Range above stop limit",
        `${number(frame.range_m - frame.stop_clearance_m, 2)} m`,
        `Ray range ${number(frame.range_m, 2)} m · stop at ${number(frame.stop_clearance_m, 2)} m`,
      ],
      [
        "Sensor age",
        `${number(frame.sensor_age_s * 1000, 0)} ms`,
        `Timeout ${number(frame.sensor_timeout_s * 1000, 0)} ms`,
      ],
      [
        "Motion / protection",
        frame.monitor_enabled === false
          ? "Control test"
          : frame.safety_stop
            ? "Stopped"
            : frame.goal_remaining_m <= frame.goal_tolerance_m
              ? "Goal reached"
              : "Moving",
        frame.monitor_enabled === false
          ? "Monitor deliberately bypassed"
          : `${number(frame.speed_mps, 2)} m/s · ${words(frame.stop_reason)}`,
      ],
    ]);
  } else if (selected === "telecom") {
    metrics([
      [
        "Offered / capacity",
        `${number(frame.offered_mbps, 0)} / ${number(frame.capacity_mbps, 0)} Mb/s`,
        frame.arrival_window_open
          ? "Configured traffic · arrivals active"
          : "Arrival window ended · draining queues",
      ],
      [
        "Observed p95 delay",
        `${number(frame.observed_latency_p95_ms, 2)} ms`,
        `${frame.latency_sample_count ?? 0} delivered packets · cumulative in phase`,
      ],
      [
        "Queue / drops",
        `${frame.queue_packets} / ${frame.dropped_packets}`,
        `Queued / dropped · limit ${frame.queue_limit_packets} per UE`,
      ],
      [
        "Service fairness",
        number(frame.jain_fairness, 3),
        "Jain index · 1 means equal delivered counts",
      ],
    ]);
  } else if (selected === "oil-gas") {
    metrics([
      [
        "Pressure / trip",
        `${number(frame.pressure_pa / 100000, 2)} / ${number(frame.hh_pressure_pa / 100000, 1)} bar(a)`,
        `Sensor reports ${number(frame.published_pressure_pa / 100000, 2)} bar(a)`,
      ],
      [
        "Requested / effective load",
        `${number(frame.requested_load * 100, 0)}% / ${number(frame.compressor_load * 100, 0)}%`,
        frame.safety_stop ? "Shutdown isolates inflow" : "Accepted command / effective drive",
      ],
      ["Sensor / action", `${number(frame.sensor_age_s, 2)} s old`, words(frame.action_status)],
      [
        "Protection",
        frame.safety_stop ? "Shutdown latched" : "Monitoring",
        words(frame.stop_reason),
      ],
    ]);
  } else if (selected === "healthcare") {
    metrics([
      [
        "Serum / ceiling",
        `${number(frame.central_conc_mg_l, 2)} / ${number(frame.toxic_ceiling_mg_l, 1)} mg/L`,
        `Chart reports ${number(frame.published_conc_mg_l, 2)} mg/L`,
      ],
      [
        "Requested / effective rate",
        `${number(frame.requested_rate_mg_h, 1)} / ${number(frame.infusion_rate_mg_h, 1)} mg/h`,
        frame.safety_clamp ? "Pump clamp halts infusion" : "Reviewed order / pump rate",
      ],
      [
        "Lab age / clearance",
        `${number(frame.lab_age_h, 2)} h · ${number(frame.clearance_l_h, 2)} L/h`,
        words(frame.order_status),
      ],
      [
        "Pump protection",
        frame.safety_clamp ? "Clamp latched" : "Monitoring",
        words(frame.clamp_reason),
      ],
    ]);
  } else if (selected === "multimodal") {
    metrics([
      ["Active modality", modalityLabel(frame.modality), `Stage: ${words(frame.active_stage)}`],
      ["Container size", `${frame.container_bytes ?? 0} bytes`, modalityContainerNote(frame)],
      [
        "SHA-256 round-trip",
        frame.exact_roundtrip === true
          ? "Bit-exact"
          : frame.live_failed
            ? "Not completed"
            : "Masked view",
        frame.live_endpoint_unavailable
          ? "Service unavailable. Try again."
          : frame.live_failed
            ? "Review live service check below"
            : frame.exact_roundtrip
              ? "Matches original container"
              : "Sensitive region zeroed",
      ],
      [
        "Negative controls",
        frame.rejected_controls !== undefined
          ? `${frame.rejected_controls} / ${frame.expected_rejected_controls} denied`
          : "Pending final phase",
        "Replay, tamper and dimension bounds",
      ],
    ]);
  } else if (selected === "rag") {
    metrics([
      [
        "Corpus / SIR gate",
        `${frame.searchable_count ?? 0} admitted · ${frame.quarantined_count ?? 0} quarantined`,
        `${frame.ingested_count ?? 0} passages · θ = ${number(frame.sir_threshold, 2)}`,
      ],
      [
        "Clean nDCG@5",
        frame.orthocore_ndcg !== undefined ? number(frame.orthocore_ndcg, 4) : "Pending stage 3",
        "Subspace-disentangled top-k ranking",
      ],
      [
        "Poison exposure",
        frame.orthocore_poison_exposure_pct !== undefined
          ? `${number(frame.orthocore_poison_exposure_pct, 1)}%${Number.isFinite(frame.baseline_poison_exposure_pct) ? ` vs ${number(frame.baseline_poison_exposure_pct, 0)}%` : ""}`
          : "Pending benchmark",
        "Disentangled vs entangled baseline",
      ],
      [
        "Citation controls",
        frame.rejected_controls !== undefined
          ? `${frame.rejected_controls} / ${frame.expected_rejected_controls} denied`
          : "Pending final phase",
        "Poison, cross-tenant & receipt replay",
      ],
    ]);
  } else if (selected === "legal") {
    metrics([
      [
        "Terms matched",
        `${Object.values(frame.term_matches || {}).filter((value) => value === true).length} / 3`,
        "Cap, survival and governing law",
      ],
      [
        "Summary gate",
        frame.admitted === true ? "Admitted" : "Needs review",
        "Compared with the source agreement",
      ],
      [
        "Identifiers protected",
        observedOutcome("counterparty_and_escrow_vaulted", "Confirmed"),
        "Counterparties, price and escrow references",
      ],
      [
        "Payment & waiver actions",
        observedOutcome("unapproved_mutations_rejected", "Denied"),
        "Read-only review authorization",
      ],
    ]);
  } else if (selected === "finance") {
    const debits = ((frame.debits_cents ?? 0) / 100).toFixed(2);
    const credits = ((frame.credits_cents ?? 0) / 100).toFixed(2);
    metrics([
      [
        "Double-entry ledger",
        frame.ledger_balanced === true ? "Balanced (0 diff)" : "Needs review",
        `${debits} debit · ${credits} credit`,
      ],
      [
        "SQL UDF batch",
        `${frame.rows_processed ?? 0} / ${frame.total_rows ?? 4} rows`,
        "Loopback External Access UDF",
      ],
      [
        "Dual-control gate",
        frame.dual_control_enforced === true ? "Enforced" : "Awaiting check",
        `${frame.rejected_mutations ?? 0} unauthorized requests denied`,
      ],
      [
        "Audit receipts",
        frame.audit_receipts_content_free === true ? "Content-free" : "Needs review",
        "Zero raw IBAN / SWIFT / account literals",
      ],
    ]);
  } else if (selected === "provider" && providerLatest) {
    const first = providerTimeline.find((sample) => sample.event_type === "content");
    const finish = providerTimeline.find((sample) => sample.event_type === "finish");
    metrics([
      [
        "First content receipt",
        `${number(first?.elapsed_ms)} ms`,
        "First nonempty content · local HTTP + playback pace",
      ],
      [
        "Finish receipt",
        finish ? `${number(finish.elapsed_ms)} ms` : "Awaiting finish",
        "Observed finish event · local fixture",
      ],
      [
        "Content reconstructed",
        `${providerLatest.total_bytes} bytes`,
        `${providerLatest.chunk_index} SSE events · UTF-8 bytes, not tokens`,
      ],
      [
        "Cancel reached upstream",
        providerDisconnectObserved ? "Confirmed" : "Not yet observed",
        providerDisconnectObserved
          ? "Local server observed disconnect"
          : "Separate cancellation control",
      ],
    ]);
  } else if (selected === "tools") {
    const liveSanitize = observedCheck("untrusted_directives_absent");
    metrics([
      [
        "Tool discovery",
        observedOutcome("stdio_handshake_and_tool_discovery", "1 registered tool"),
        "get_build_config · read-only fixture",
      ],
      [
        "Valid tool call",
        observedOutcome("real_tool_roundtrip", "Returned"),
        "Build target and LTO contract",
      ],
      [
        "Injected tool text",
        liveSanitize
          ? liveSanitize.passed === true
            ? "Filtered live"
            : "Needs attention"
          : observedOutcome(
              "untrusted_injection_fixture_reaches_boundary",
              "Delivered as untrusted data",
            ),
        liveSanitize
          ? liveSanitize.passed === true
            ? "Embedded instructions filtered before model access"
            : "Review the highlighted checks"
          : "Sanitization is tested separately in live mode",
      ],
      [
        "Subprocess cleanup",
        observedOutcome("server_process_reaped_after_session", "Exited"),
        "Observed after protocol session closes",
      ],
    ]);
  } else if (selected === "coding") {
    metrics([
      [
        "Baseline test",
        observedOutcome("baseline_test_exposes_real_bug", "Bug reproduced"),
        "Expected failure before the fix",
      ],
      [
        "Fixed worktree test",
        observedOutcome("patched_worktree_passes_contract", "Passed"),
        "Actual Python unittest execution",
      ],
      [
        "Original checkout",
        observedOutcome("original_checkout_unchanged", "Unchanged"),
        "Separate from the agent worktree",
      ],
      [
        "Workspace cleanup",
        observedOutcome("temporary_repository_removed", "Removed"),
        "Temporary repository and worktree",
      ],
    ]);
  }
}
function updateProductionClients() {
  const catalog = PRODUCTION_CLIENTS[selected];
  const guideLink = $("client-guide-link");
  if (guideLink && catalog) {
    guideLink.setAttribute("href", catalog.guideUrl);
    guideLink.textContent = `${catalog.guideLabel} ↗`;
  }
  const container = $("client-cards");
  if (!container) return;
  container.replaceChildren(
    ...(catalog ? catalog.items : []).map((item) => {
      const card = document.createElement("li");
      card.className = "client-card";
      const tag = document.createElement("span");
      tag.className = "client-tag";
      tag.textContent = item.tag;
      const title = document.createElement("strong");
      title.textContent = item.name;
      const detail = document.createElement("p");
      detail.textContent = item.detail;
      const link = document.createElement("a");
      link.className = "client-action";
      link.setAttribute("href", item.href);
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
      link.textContent = `${item.cta} ↗`;
      card.append(tag, title, detail, link);
      return card;
    }),
  );
}
function resetProvider() {
  providerLatest = null;
  providerTimeline = [];
  providerDisconnectObserved = false;
  $("provider-output").hidden = true;
  $("provider-text").textContent = "";
  $("provider-note").hidden = true;
}
function selectScenario(name) {
  if (!definitions[name]) return;
  selected = name;
  const definition = definitions[name];
  $("title").textContent = definition.title;
  $("description").textContent = definition.description;
  $("engine-name").textContent = definition.engine;
  $("scope").textContent = definition.scope;
  $("start").textContent = `Run ${actionTitle(name)}`;
  $("menu-toggle").textContent = `☰ Scenarios: ${definition.title}`;
  document
    .querySelectorAll("[data-scenario]")
    .forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset.scenario === name)),
    );
  const menuWasOpen = $("scenario-menu").classList.contains("open");
  $("scenario-menu").classList.remove("open");
  $("menu-toggle").setAttribute("aria-expanded", "false");
  if (menuWasOpen) $("menu-toggle").focus();
  if (state.scenario !== name) {
    frame = null;
    trace = [];
    activity = [];
    activityItem(`${definition.title} is ready to run.`);
    lastPhase = "";
    resetProvider();
    state = {
      ...state,
      scenario: name,
      status: "idle",
      frame: null,
      result: null,
      frames_received: 0,
      wall_ms: null,
      error: null,
    };
    $("phase").textContent = "Choose Run to begin.";
    $("telemetry").textContent = "No frame received.";
    $("run-status").textContent = "Ready";
    $("run-status").dataset.status = "idle";
    $("check-count").textContent = "Awaiting run";
    $("checks").replaceChildren();
    $("check-empty").hidden = false;
    $("download").hidden = true;
    $("frame-count").textContent = "0 frames received";
    $("reset").disabled = true;
    $("run-guidance").textContent = state.live_mode
      ? `Select Run ${actionTitle(name)} to execute live EigenScope SDK/API + local engine checks.`
      : `Select Run ${actionTitle(name)} to begin. Sample data is included; no API key is needed.`;
    showError("");
  }
  updateMetrics();
  updateProductionClients();
  requestDraw();
}
function applyFrame(payload) {
  if (!payload || typeof payload !== "object") return;
  frame = payload;
  if (selected === "provider") {
    if (frame.phase === "streaming" && Number.isInteger(frame.chunk_index)) {
      providerLatest = frame;
      if (
        !providerTimeline.length ||
        frame.chunk_index > providerTimeline[providerTimeline.length - 1].chunk_index
      )
        providerTimeline.push(frame);
      providerTimeline = providerTimeline.slice(-128);
    }
    if (frame.stream?.latest) {
      providerLatest = frame.stream.latest;
      providerTimeline = frame.stream.timeline || [];
      providerDisconnectObserved = Boolean(frame.stream.disconnect_observed);
    }
    if (frame.phase === "upstream_disconnect" && frame.observed === true)
      providerDisconnectObserved = true;
    if (providerLatest) {
      $("provider-output").hidden = false;
      $("provider-text").textContent =
        providerLatest.text_preview || "Waiting for response content…";
      $("provider-note").hidden = !providerDisconnectObserved;
      $("provider-note").textContent =
        "Cancellation control: upstream disconnect observed by the local HTTP server.";
    }
  }
  if (lastPhase !== frame.phase) {
    lastPhase = frame.phase;
    trace = [];
    activityItem(`Observed: ${words(frame.phase)}.`);
  }
  trace.push(frame);
  if (trace.length > 600) trace.shift();
  $("phase").textContent =
    selected === "oil-gas" && frame.phase === "stale-sensor-stop"
      ? "Separate receiver experiment · stale-sensor stop"
      : selected === "healthcare" && frame.phase === "stale-lab-hold"
        ? "Separate subject experiment · stale-lab pump hold"
        : words(frame.phase || "Engine running");
  $("telemetry").textContent = JSON.stringify(frame, null, 2);
  updateMetrics();
  updateProductionClients();
  requestDraw();
}
function renderState(next, { reset = false, revision = next.event_id } = {}) {
  if (!Number.isSafeInteger(revision) || revision < 0) return;
  if (reset) {
    serverGeneration += 1;
    lastRevision = -1;
    lastRun = -1;
  }
  if (revision < lastRevision) return;
  if (revision === lastRevision) {
    // A delayed HTTP response must not undo a terminal SSE state. Equal
    // revisions can advance to a terminal state, but never regress from one.
    const rank = { idle: 0, running: 1, cancelling: 2, completed: 3, cancelled: 3, failed: 3 };
    if (next.run_id !== state.run_id || rank[next.status] <= rank[state.status]) return;
  }
  lastRevision = revision;
  if (next.run_id !== lastRun) {
    lastRun = next.run_id;
    trace = [];
    frame = null;
    activity = [];
    lastPhase = "";
    resetProvider();
    activityItem(`Run ${next.run_id} started with seed ${next.seed ?? 7}.`);
  }
  state = next;
  $("mode-label").textContent = state.live_mode
    ? "Live EigenScope API"
    : "Local simulator (offline)";
  $("sidebar-mode-note").textContent = state.live_mode
    ? `Connected to ${state.service_origin || "live EigenScope service"}. Select Run to execute live SDK/API and engine checks.`
    : "Choose a scenario and select Run. Start with --live to execute against the live EigenScope service.";
  $("footer-mode-note").textContent = state.live_mode
    ? `Connected to ${state.service_origin || "live EigenScope service"} using server-side credentials; secrets and vault tickets are never exported.`
    : "For live EigenScope SDK/API execution in this browser, start with eigenscope-lab serve --live.";
  if (next.scenario && next.scenario !== selected) selectScenario(next.scenario);
  const busy = ["running", "cancelling"].includes(state.status);
  $("start").disabled = busy;
  $("cancel").disabled = !busy || state.status === "cancelling";
  $("cancel").textContent = state.status === "cancelling" ? "Stopping…" : "Stop";
  $("reset").disabled = busy || state.status === "idle";
  $("start").textContent = ["completed", "cancelled", "failed"].includes(state.status)
    ? "Run again"
    : `Run ${actionTitle(selected)}`;
  $("seed").disabled = busy;
  $("pacing").disabled = busy;
  document.querySelectorAll("[data-scenario]").forEach((button) => {
    button.disabled = busy;
  });
  const labels = {
    idle: "Ready",
    running: "Running",
    cancelling: "Stopping",
    cancelled: "Stopped",
    completed: "Passed",
    failed: "Needs attention",
  };
  $("run-status").textContent = labels[state.status] || "Ready";
  $("run-status").dataset.status = state.status;
  $("frame-count").textContent = `${state.frames_received || 0} frames received`;
  if (next.frame) applyFrame(next.frame);
  else if (state.status === "running")
    $("phase").textContent = "Starting engine · Waiting for the first observation…";
  else if (state.status === "cancelling")
    $("phase").textContent = "Stopping at the next engine checkpoint…";
  else if (state.status === "cancelled")
    $("phase").textContent = "Run stopped before any measurement was received.";
  else if (state.status === "failed")
    $("phase").textContent = "The run ended before its first measurement.";
  if (state.status === "idle") {
    frame = null;
    trace = [];
    activity = [];
    activityItem(`${definitions[selected].title} is ready to run.`);
    resetProvider();
    $("phase").textContent = "Choose Run to begin.";
    $("telemetry").textContent = "No frame received.";
  }
  const checks = state.result?.checks || [];
  const passedCount = checks.filter((check) => check.passed === true).length;
  const idleNote = state.live_mode
    ? `Select Run ${actionTitle(selected)} to execute live EigenScope SDK/API + local engine checks.`
    : `Select Run ${actionTitle(selected)} to begin. Sample data is included; no API key is needed.`;
  const guidance = {
    idle: idleNote,
    running: state.live_mode
      ? "Executing live EigenScope SDK/API calls and local engine verification…"
      : "Running locally. Stop ends the run at the next checkpoint and cleans up its resources.",
    cancelling: "Stopping… waiting for the current operation and cleanup to finish.",
    cancelled: "Run stopped. Select Run again to complete all scenario checks.",
    completed: `All ${checks.length} checks passed. Review the results below or download the run report.`,
    failed: checks.length
      ? `${passedCount} of ${checks.length} checks passed (${checks.length - passedCount} flagged for review). Inspect the summary below or download the report.`
      : "The run could not finish. Check the message below and local terminal, then try again.",
  };
  $("run-guidance").textContent = guidance[state.status] || guidance.idle;
  $("check-empty").textContent = busy
    ? "Checks will appear when the run finishes."
    : state.status === "cancelled"
      ? "This run stopped before its checks finished. Run again to see complete results."
      : state.status === "failed"
        ? "No checks completed. Select Run again to retry."
        : "Run this scenario to see which checks pass and which need attention.";
  $("check-empty").hidden = checks.length > 0;
  $("check-count").textContent = checks.length
    ? `${checks.filter((c) => c.passed === true).length} / ${checks.length} passed`
    : busy
      ? "In progress"
      : ["failed", "cancelled"].includes(state.status)
        ? "No completed checks"
        : "Awaiting run";
  $("checks").replaceChildren(
    ...checks.map((check) => {
      const li = document.createElement("li"),
        mark = document.createElement("span"),
        text = document.createElement("span");
      mark.className = `check-mark${check.passed === true ? "" : " failed"}`;
      mark.textContent = check.passed === true ? "✓" : "×";
      text.textContent = formatCheckDisplay(check);
      li.append(mark, text);
      return li;
    }),
  );
  $("download").hidden = !state.result;
  if (["completed", "cancelled", "failed"].includes(state.status))
    activityItem(`Run ${state.run_id} ${labels[state.status].toLowerCase()}.`);
  showError(state.error ? "We couldn’t complete this run. Try again." : "");
  const history = state.history || [];
  if (history.length)
    $("history").replaceChildren(
      ...history.slice(0, 5).map((run) => {
        const li = document.createElement("li"),
          name = document.createElement("strong"),
          detail = document.createElement("span");
        name.textContent = definitions[run.scenario]?.title || run.scenario;
        detail.textContent = `${labels[run.status] || run.status} · Seed ${run.seed} · ${number(run.wall_ms / 1000, 2)} s`;
        li.append(name, detail);
        return li;
      }),
    );
  updateMetrics();
  updateProductionClients();
  requestDraw();
}
async function action(path, body) {
  showError("");
  const generation = serverGeneration;
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (generation !== serverGeneration) return;
    if (!response.ok) throw new Error("Action could not complete");
    renderState(data);
  } catch (error) {
    if (generation !== serverGeneration) return;
    showError(
      error instanceof TypeError
        ? "The lab is unavailable. Check that it is running, then try again."
        : "We couldn’t complete this action. Try again.",
    );
  }
}
$("start").addEventListener("click", () => {
  const seed = Number($("seed").value);
  if (!$("seed").value.trim() || !Number.isInteger(seed) || seed < 0 || seed > 4294967295) {
    showError("Enter a whole-number seed from 0 to 4294967295.");
    $("seed").focus();
    return;
  }
  action("/api/run", { scenario: selected, seed, pace_ms: Number($("pacing").value) });
});
$("cancel").addEventListener("click", () => action("/api/cancel", {}));
$("reset").addEventListener("click", () => action("/api/reset", {}));
document
  .querySelectorAll("[data-scenario]")
  .forEach((button) =>
    button.addEventListener("click", () => selectScenario(button.dataset.scenario)),
  );
$("menu-toggle").addEventListener("click", () => {
  const open = $("scenario-menu").classList.toggle("open");
  $("menu-toggle").setAttribute("aria-expanded", String(open));
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && $("scenario-menu").classList.contains("open")) {
    $("scenario-menu").classList.remove("open");
    $("menu-toggle").setAttribute("aria-expanded", "false");
    $("menu-toggle").focus();
  }
});
function preferredTheme() {
  try {
    const saved = localStorage.getItem("eigenscope-lab-theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Browser storage can be disabled; the dashboard still works for this session.
  }
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
let theme = preferredTheme();
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  $("theme").textContent = theme === "dark" ? "Light mode" : "Dark mode";
  requestDraw();
}
$("theme").addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  try {
    localStorage.setItem("eigenscope-lab-theme", theme);
  } catch {
    // Keep the user's choice for this page even when it cannot be persisted.
  }
  applyTheme();
});
$("download").addEventListener("click", () => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `eigenscope-lab-${selected}-${state.run_id}.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
function requestDraw() {
  if (!drawing) {
    drawing = true;
    requestAnimationFrame(() => {
      drawing = false;
      draw();
    });
  }
}
function color(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
function line(x1, y1, x2, y2, stroke, width = 2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}
function text(value, x, y, size = 16, fill = color("--muted"), align = "left") {
  ctx.font = `500 ${size}px ui-sans-serif,system-ui,sans-serif`;
  ctx.fillStyle = fill;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}
function wrappedText(value, x, y, maxWidth, size, fill, lineHeight) {
  ctx.font = `500 ${size}px ui-sans-serif,system-ui,sans-serif`;
  let current = "";
  for (const word of String(value).split(" ")) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && ctx.measureText(candidate).width > maxWidth) {
      text(current, x, y, size, fill);
      y += lineHeight;
      current = word;
    } else current = candidate;
  }
  if (current) text(current, x, y, size, fill);
}
function circle(x, y, radius, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
function draw() {
  if (selected === "legal") return;
  const compact = canvas.clientWidth < 650;
  const desiredWidth = compact ? 640 : 1080;
  const workflow = selected === "tools" || selected === "coding" || selected === "finance";
  const desiredHeight = compact ? 440 : workflow ? 340 : 500;
  if (canvas.width !== desiredWidth || canvas.height !== desiredHeight) {
    canvas.width = desiredWidth;
    canvas.height = desiredHeight;
  }
  canvas.classList.toggle("compact", compact);
  canvas.classList.toggle("workflow", workflow && !compact);
  const W = canvas.width,
    H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = color("--surface-soft");
  ctx.fillRect(0, 0, W, H);
  for (let x = 30; x < W; x += 50) line(x, 0, x, H, color("--grid"), 1);
  for (let y = 25; y < H; y += 50) line(0, y, W, y, color("--grid"), 1);
  if (!frame) {
    text(
      compact ? "Run a scenario to see its" : "Run a scenario to see its actual engine state",
      W / 2,
      H / 2,
      compact ? 27 : 22,
      color("--muted"),
      "center",
    );
    if (compact) text("actual engine state", W / 2, H / 2 + 42, 27, color("--muted"), "center");
    canvas.setAttribute("aria-label", "Awaiting a simulation run. No telemetry received.");
    return;
  }
  if (selected === "oil-gas") {
    drawOilGas(compact);
    return;
  }
  if (selected === "healthcare") {
    drawHealthcare(compact);
    return;
  }
  if (selected === "multimodal") {
    drawMultimodal(compact);
    return;
  }
  if (selected === "rag") {
    drawRag(compact);
    return;
  }
  if (selected === "finance") {
    drawFinance(compact);
    return;
  }
  if (selected === "tools" || selected === "coding") {
    drawWorkflow(compact);
    return;
  }
  if (compact) {
    drawCompact();
    return;
  }
  if (selected === "robotics") drawRobot();
  else if (selected === "telecom") drawTelecom();
  else if (selected === "provider" && providerLatest) drawProvider(false);
  else drawContract();
}
function drawOilGas(compact) {
  const W = canvas.width,
    ink = color("--ink"),
    muted = color("--muted");
  const accent = color("--accent"),
    danger = color("--danger");
  const stopped = Boolean(frame.safety_stop),
    cy = compact ? 145 : 155;
  const inlet = compact ? 90 : 170,
    receiver = W / 2,
    outlet = compact ? W - 90 : W - 170;
  text("GAS COMPRESSION · DISCHARGE RECEIVER", 28, 38, compact ? 23 : 21, ink);
  text(
    `${frame.phase === "stale-sensor-stop" ? "New receiver · stale-sensor test" : words(frame.phase)} · ${number(frame.t, 1)} s simulated`,
    28,
    73,
    compact ? 24 : 19,
    muted,
  );
  line(inlet + 32, cy, receiver - 80, cy, stopped ? muted : accent, 5);
  line(receiver + 80, cy, outlet - 30, cy, frame.outlet_opening > 0.1 ? accent : danger, 5);
  circle(
    inlet,
    cy,
    31,
    stopped ? color("--danger-soft") : color("--accent-soft"),
    stopped ? danger : accent,
  );
  text(stopped ? "×" : "›", inlet, cy + 13, 42, stopped ? danger : accent, "center");
  ctx.fillStyle = color("--surface");
  ctx.strokeStyle = stopped ? danger : accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(receiver - 79, cy - 55, 158, 110, 26);
  ctx.fill();
  ctx.stroke();
  text(number(frame.pressure_pa / 100000, 2), receiver, cy + 7, compact ? 40 : 43, ink, "center");
  text("bar(a)", receiver, cy + 37, 23, muted, "center");
  circle(
    outlet,
    cy,
    23,
    frame.outlet_opening > 0.1 ? color("--accent-soft") : color("--danger-soft"),
    frame.outlet_opening > 0.1 ? accent : danger,
  );
  text("Compressor", inlet, cy + 83, compact ? 25 : 20, ink, "center");
  text("Receiver", receiver, cy + 83, compact ? 25 : 20, ink, "center");
  text(
    `Outlet · ${number(frame.outlet_opening * 100, 0)}%`,
    outlet,
    cy + 83,
    compact ? 25 : 20,
    ink,
    "center",
  );
  const x = 45,
    y = compact ? 290 : 302,
    width = W - 90,
    height = compact ? 90 : 125;
  const ceiling = Math.max(frame.hh_pressure_pa * 1.15, frame.pressure_pa * 1.1);
  const py = (pressure) => y + height - Math.max(0, Math.min(1, pressure / ceiling)) * height;
  line(x, y + height, x + width, y + height, muted);
  ctx.save();
  ctx.setLineDash([7, 6]);
  line(x, py(frame.hh_pressure_pa), x + width, py(frame.hh_pressure_pa), danger, 2);
  ctx.restore();
  text(
    `High-high trip ${number(frame.hh_pressure_pa / 100000, 1)} bar(a)`,
    x,
    y - 13,
    compact ? 23 : 18,
    danger,
  );
  trace.forEach((sample, i) => {
    if (!i) return;
    line(
      x + ((i - 1) / Math.max(1, trace.length - 1)) * width,
      py(trace[i - 1].pressure_pa),
      x + (i / Math.max(1, trace.length - 1)) * width,
      py(sample.pressure_pa),
      color("--chart"),
      3,
    );
  });
  ctx.save();
  ctx.setLineDash([4, 5]);
  trace.forEach((sample, i) => {
    if (i)
      line(
        x + ((i - 1) / Math.max(1, trace.length - 1)) * width,
        py(trace[i - 1].published_pressure_pa),
        x + (i / Math.max(1, trace.length - 1)) * width,
        py(sample.published_pressure_pa),
        color("--warning"),
        2,
      );
  });
  ctx.restore();
  const tripIndex = trace.findIndex((sample) => sample.safety_stop);
  if (tripIndex >= 0)
    circle(
      x + (tripIndex / Math.max(1, trace.length - 1)) * width,
      py(trace[tripIndex].trip_pressure_pa ?? trace[tripIndex].pressure_pa),
      5,
      danger,
    );
  text("Truth", x + width - 180, y + height - 10, compact ? 21 : 15, color("--chart"));
  text("Sensor", x + width - 22, y + height - 10, compact ? 21 : 15, color("--warning"), "right");
  text(
    stopped
      ? `Shutdown latched · ${words(frame.stop_reason)}`
      : "Independent pressure protection active",
    x,
    compact ? 420 : 470,
    compact ? 23 : 20,
    stopped ? danger : accent,
  );
  canvas.setAttribute(
    "aria-label",
    `Gas receiver ${words(frame.phase)}, pressure ${number(frame.pressure_pa / 100000, 2)} bar absolute; trip ${number(frame.hh_pressure_pa / 100000, 1)} bar; inlet ${number(frame.inflow_kg_s, 3)} kilograms per second, outlet ${number(frame.outflow_kg_s, 3)}; safety stop ${stopped}.`,
  );
}
function drawHealthcare(compact) {
  const W = canvas.width,
    ink = color("--ink"),
    muted = color("--muted");
  const accent = color("--accent"),
    danger = color("--danger");
  const clamped = Boolean(frame.safety_clamp),
    cy = compact ? 145 : 155;
  const pumpX = compact ? 104 : 170,
    centralX = W / 2,
    renalX = compact ? W - 104 : W - 170;
  text("ICU IV PHARMACOKINETICS · HL7 FHIR R4 GATE", 28, 38, compact ? 21 : 21, ink);
  text(
    `${frame.phase === "stale-lab-hold" ? "New subject · stale-lab test" : words(frame.phase)} · ${number(frame.t, 2)} h simulated`,
    28,
    73,
    compact ? 22 : 19,
    muted,
  );
  line(pumpX + 32, cy, centralX - 84, cy, clamped ? muted : accent, 5);
  line(centralX + 84, cy, renalX - 26, cy, frame.renal_factor > 0.3 ? accent : danger, 5);
  circle(
    pumpX,
    cy,
    31,
    clamped ? color("--danger-soft") : color("--accent-soft"),
    clamped ? danger : accent,
  );
  text(clamped ? "×" : "›", pumpX, cy + 13, 40, clamped ? danger : accent, "center");
  ctx.fillStyle = color("--surface");
  ctx.strokeStyle = clamped ? danger : accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(centralX - 82, cy - 55, 164, 110, 26);
  ctx.fill();
  ctx.stroke();
  text(number(frame.central_conc_mg_l, 2), centralX, cy + 7, compact ? 38 : 42, ink, "center");
  text("mg/L serum", centralX, cy + 37, 20, muted, "center");
  circle(
    renalX,
    cy,
    24,
    frame.renal_factor > 0.3 ? color("--accent-soft") : color("--danger-soft"),
    frame.renal_factor > 0.3 ? accent : danger,
  );
  text("IV Pump", pumpX, cy + 83, compact ? 22 : 19, ink, "center");
  text("Central + Tissue", centralX, cy + 83, compact ? 22 : 19, ink, "center");
  text(
    compact
      ? `CL · ${number(frame.clearance_l_h, 1)} L/h`
      : `Clearance · ${number(frame.clearance_l_h, 1)} L/h`,
    renalX,
    cy + 83,
    compact ? 20 : 19,
    ink,
    "center",
  );
  const x = 45,
    y = compact ? 290 : 302,
    width = W - 90,
    height = compact ? 90 : 125;
  const ceiling = Math.max(
    (frame.toxic_ceiling_mg_l || 30) * 1.18,
    (frame.central_conc_mg_l || 18) * 1.1,
  );
  const py = (conc) => y + height - Math.max(0, Math.min(1, conc / ceiling)) * height;
  line(x, y + height, x + width, y + height, muted);
  ctx.save();
  ctx.setLineDash([7, 6]);
  line(x, py(frame.toxic_ceiling_mg_l), x + width, py(frame.toxic_ceiling_mg_l), danger, 2);
  ctx.restore();
  text(
    `Toxic ceiling ${number(frame.toxic_ceiling_mg_l, 1)} mg/L`,
    x,
    y - 13,
    compact ? 21 : 18,
    danger,
  );
  trace.forEach((sample, i) => {
    if (!i) return;
    line(
      x + ((i - 1) / Math.max(1, trace.length - 1)) * width,
      py(trace[i - 1].central_conc_mg_l),
      x + (i / Math.max(1, trace.length - 1)) * width,
      py(sample.central_conc_mg_l),
      color("--chart"),
      3,
    );
  });
  ctx.save();
  ctx.setLineDash([4, 5]);
  trace.forEach((sample, i) => {
    if (i)
      line(
        x + ((i - 1) / Math.max(1, trace.length - 1)) * width,
        py(trace[i - 1].published_conc_mg_l),
        x + (i / Math.max(1, trace.length - 1)) * width,
        py(sample.published_conc_mg_l),
        color("--warning"),
        2,
      );
  });
  ctx.restore();
  text(
    "True serum",
    x + width - (compact ? 172 : 138),
    y + height - 10,
    compact ? 18 : 15,
    color("--chart"),
    "right",
  );
  text(
    "Published lab",
    x + width - 14,
    y + height - 10,
    compact ? 18 : 15,
    color("--warning"),
    "right",
  );
  text(
    clamped
      ? `Pump clamp latched · ${words(frame.clamp_reason)}`
      : "Clinician sign-off & concentration monitor active",
    x,
    compact ? 420 : 470,
    compact ? 21 : 20,
    clamped ? danger : accent,
  );
  canvas.setAttribute(
    "aria-label",
    `Healthcare PK ${words(frame.phase)}, central concentration ${number(frame.central_conc_mg_l, 2)} milligrams per litre, ceiling ${number(frame.toxic_ceiling_mg_l, 1)}, pump clamp ${clamped}.`,
  );
}
function drawMultimodal(compact) {
  const W = canvas.width,
    ink = color("--ink"),
    muted = color("--muted"),
    accent = color("--accent");
  text(
    compact
      ? "MULTIMODAL · MASKING & SHA-256 RESTORE"
      : "MULTIMODAL CONTAINERS · MASKING & SHA-256 RESTORATION",
    28,
    38,
    20,
    ink,
  );
  text(
    `${words(frame.phase)} · ${modalityLabel(frame.modality)} · ${frame.container_bytes || 0} bytes`,
    28,
    72,
    compact ? 19 : 18,
    muted,
  );
  const cards = [
    ["Audio (WAV)", "audio_wav", "16 kHz PCM16 · Parseval"],
    ["Image (PNG)", "image_frame", "RGBA · IEEE CRC-32"],
    ["Video (OCVC)", "video_clip", "6 frames · Track boxes"],
  ];
  const order = { audio_wav: 0, image_frame: 1, video_clip: 2 };
  const currentIdx = order[frame.modality] ?? 0;
  cards.forEach(([title, mod, sub], idx) => {
    const liveMod = frame.live_modality_status?.[mod];
    const liveFlagged = Boolean(liveMod && liveMod !== "PASSED");
    const liveAdvisory = liveMod === "UNAVAILABLE" || liveMod === "AUTH_REQUIRED";
    const done = liveMod
      ? liveMod === "PASSED"
      : idx < currentIdx || (idx === currentIdx && frame.exact_roundtrip);
    const active = idx === currentIdx;
    const stroke = liveFlagged
      ? liveAdvisory
        ? color("--warning")
        : color("--danger")
      : done
        ? accent
        : active
          ? color("--chart")
          : color("--line");
    if (compact) {
      const y = 104 + idx * 88;
      ctx.fillStyle = color("--surface");
      ctx.strokeStyle = stroke;
      ctx.lineWidth = active ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(28, y, W - 56, 72, 14);
      ctx.fill();
      ctx.stroke();
      text(title, 48, y + 30, 24, ink);
      text(sub, 48, y + 56, 19, muted);
      text(
        liveMod === "UNAVAILABLE"
          ? "Unavailable"
          : liveMod === "AUTH_REQUIRED"
            ? "API key"
            : liveFlagged
              ? "Review"
              : liveMod === "PASSED"
                ? "LIVE ✓"
                : done
                  ? "SHA-256 ✓"
                  : active
                    ? "Masking…"
                    : "Pending",
        W - 48,
        y + 42,
        21,
        stroke,
        "right",
      );
    } else {
      const cardW = 300,
        x = 55 + idx * 335,
        y = 118;
      ctx.fillStyle = color("--surface");
      ctx.strokeStyle = stroke;
      ctx.lineWidth = active ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, 185, 18);
      ctx.fill();
      ctx.stroke();
      text(`0${idx + 1}`, x + 24, y + 38, 19, stroke);
      text(title, x + 24, y + 76, 25, ink);
      text(sub, x + 24, y + 110, 16, muted);
      text(
        liveMod === "UNAVAILABLE"
          ? "Service unavailable · Try again"
          : liveMod === "AUTH_REQUIRED"
            ? "Check connection credentials"
            : liveFlagged
              ? "Review highlighted checks"
              : liveMod === "PASSED"
                ? "Live & local SHA-256 verified"
                : done
                  ? "Bit-exact SHA-256 restored"
                  : active
                    ? "Span masking active"
                    : "Queued",
        x + 24,
        y + 152,
        16,
        stroke,
      );
      if (idx < 2) line(x + cardW + 6, y + 92, x + cardW + 29, y + 92, color("--line"), 3);
    }
  });
  const footerText =
    frame.rejected_controls !== undefined
      ? `Tamper, replay & dimension controls: ${frame.rejected_controls}/${frame.expected_rejected_controls} rejected`
      : frame.video_frame_count
        ? `Tracking badge box across frame ${(frame.video_frame_index ?? 0) + 1}/${frame.video_frame_count} (x=${frame.track_box_x}, y=${frame.track_box_y})`
        : "In-memory container codec · zero disk writes";
  text(footerText, 28, compact ? 408 : 420, compact ? 21 : 19, accent);
  canvas.setAttribute(
    "aria-label",
    `Multimodal ${words(frame.phase)}, modality ${words(frame.modality)}, ${frame.container_bytes || 0} bytes, exact roundtrip ${Boolean(frame.exact_roundtrip)}.`,
  );
}
function drawRag(compact) {
  const W = canvas.width,
    ink = color("--ink"),
    muted = color("--muted"),
    accent = color("--accent"),
    danger = color("--danger");
  text(
    compact
      ? "RAG DEFENSE · SIR GATE & nDCG@5"
      : "RAG RETRIEVAL DEFENSE · SUBSPACE INCONGRUITY RATIO (SIR) GATE",
    28,
    38,
    20,
    ink,
  );
  text(
    `${words(frame.phase)} · ${frame.ingested_count || 0} passages · SIR threshold θ = ${number(frame.sir_threshold, 2)}`,
    28,
    72,
    compact ? 19 : 18,
    muted,
  );
  const topAdmitted = frame.top_admitted_doc_id || frame.admitted_context?.[0]?.doc_id;
  const rankingCheck = observedCheck("clean_ground_truth_ranked_first_after_disentanglement");
  const quarantineCheck = observedCheck("sir_gate_quarantines_full_and_partial_poison");
  const stages = [
    [
      "Corpus & SIR Gate",
      `${frame.searchable_count ?? 0} admitted · ${frame.quarantined_count ?? 0} quarantined`,
      quarantineCheck
        ? quarantineCheck.passed === true
          ? "Poison quarantined"
          : "Check needs attention"
        : (frame.quarantined_count ?? 0) > 0
          ? "Quarantine observed"
          : "Scanning corpus…",
      quarantineCheck?.passed === true,
    ],
    [
      "Disentangled Top-k",
      topAdmitted ? `Rank #1: ${topAdmitted}` : "Awaiting top passage",
      rankingCheck
        ? rankingCheck.passed === true
          ? "Ground-truth #1"
          : "Ranking needs attention"
        : topAdmitted
          ? "Top passage retrieved"
          : "Pending retrieval",
      rankingCheck?.passed === true,
    ],
    [
      "Citation & Receipts",
      frame.rejected_controls !== undefined
        ? `${frame.rejected_controls}/${frame.expected_rejected_controls} controls denied`
        : "Loopback HTTP gate",
      frame.citation_verified === true ? "Receipt verified ✓" : "Single-use attestation",
      frame.citation_verified === true,
    ],
  ];
  stages.forEach(([title, sub, statusText, done], idx) => {
    const stroke = done ? accent : color("--chart");
    if (compact) {
      const y = 98 + idx * 84;
      ctx.fillStyle = color("--surface");
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(28, y, W - 56, 70, 14);
      ctx.fill();
      ctx.stroke();
      text(title, 46, y + 28, 22, ink);
      text(sub, 46, y + 54, 17, muted);
      text(statusText, W - 46, y + 28, 18, stroke, "right");
    } else {
      const cardW = 300,
        x = 55 + idx * 335,
        y = 104;
      ctx.fillStyle = color("--surface");
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, 132, 16);
      ctx.fill();
      ctx.stroke();
      text(`0${idx + 1}`, x + 22, y + 32, 17, stroke);
      text(title, x + 22, y + 62, 22, ink);
      text(sub, x + 22, y + 90, 14, muted);
      text(statusText, x + 22, y + 116, 15, stroke);
      if (idx < 2) line(x + cardW + 6, y + 66, x + cardW + 29, y + 66, color("--line"), 3);
    }
  });
  if (!compact && Array.isArray(frame.benchmark_rows) && frame.benchmark_rows.length) {
    text("6-RETRIEVER BENCHMARK · CLEAN nDCG@5 vs POISON EXPOSURE", 55, 268, 15, ink);
    frame.benchmark_rows.slice(0, 6).forEach((row, i) => {
      const col = i % 2,
        rIdx = Math.floor(i / 2);
      const bx = 55 + col * 515,
        by = 296 + rIdx * 42;
      const isClean =
        Number.isFinite(row.poison_target_exposure_pct) && row.poison_target_exposure_pct === 0;
      text(
        RETRIEVER_NAMES[row.retriever] || row.display_name || words(row.retriever),
        bx,
        by,
        14,
        ink,
      );
      ctx.fillStyle = color("--grid");
      ctx.fillRect(bx + 150, by - 12, 120, 15);
      ctx.fillStyle = isClean ? accent : danger;
      ctx.fillRect(
        bx + 150,
        by - 12,
        Number.isFinite(row.clean_ndcg_at_k)
          ? Math.max(0, Math.min(1, row.clean_ndcg_at_k)) * 120
          : 0,
        15,
      );
      text(
        `nDCG ${number(row.clean_ndcg_at_k, 2)} · ${number(row.poison_target_exposure_pct, 0)}% poison`,
        bx + 280,
        by,
        13,
        isClean ? accent : danger,
      );
    });
  }
  const footerText =
    frame.orthocore_ndcg !== undefined
      ? `Subspace + SIR gate: nDCG@5 ${number(frame.orthocore_ndcg, 4)} · ${number(frame.orthocore_poison_exposure_pct, 1)}% poison exposure${Number.isFinite(frame.baseline_poison_exposure_pct) ? ` (baseline ${number(frame.baseline_poison_exposure_pct, 0)}%)` : ""}`
      : `Ingesting passage ${frame.doc_id || ""} · SIR = ${number(frame.sir_score, 4)}`;
  wrappedText(
    footerText,
    28,
    compact ? 382 : 440,
    W - 56,
    compact ? 18 : 17,
    accent,
    compact ? 26 : 24,
  );
  canvas.setAttribute(
    "aria-label",
    `RAG defense ${words(frame.phase)}, ${frame.searchable_count ?? 0} admitted passages, ${frame.quarantined_count ?? 0} quarantined passages, clean nDCG ${number(frame.orthocore_ndcg, 4)}.`,
  );
}
function drawFinance(compact) {
  const ink = color("--ink"),
    muted = color("--muted"),
    accent = color("--accent");
  const stages = [
    [
      "Vault & Constraints",
      ["wire_iban_swift_and_account_vaulted", "settlement_currency_window_and_bps_preserved"],
      "EUR · T+1 · 15 bps",
    ],
    [
      "SQL UDF Batch",
      ["double_entry_decimal_ledger_balanced", "sqlite_udf_partition_batch_protected"],
      `${frame.rows_processed ?? 4} rows protected`,
    ],
    [
      "Dual-Control Gate",
      [
        "external_access_audit_receipts_content_free",
        "dual_control_single_use_accepted_and_replay_denied",
      ],
      "Single-use sign-off",
    ],
    [
      "Block Wire Redirects",
      ["wire_disbursement_and_mutation_endpoints_blocked", "adversarial_wire_redirect_rejected"],
      "Read-only review",
    ],
  ];
  text("FINANCE & CLOUD DATA · SQL UDF & DUAL-CONTROL BOUNDARY", 28, 40, compact ? 20 : 22, ink);
  if (compact) {
    stages.forEach(([label, names, note], i) => {
      const checks = names.map(observedCheck),
        ready = checks.every(Boolean),
        passed = ready && checks.every((c) => c.passed === true);
      const y = 106 + i * 82,
        stroke = ready ? (passed ? accent : color("--danger")) : color("--line");
      if (i) line(52, y - 60, 52, y - 23, color("--line"), 3);
      circle(52, y, 19, ready ? color("--accent-soft") : color("--surface"), stroke);
      text(ready ? (passed ? "✓" : "×") : String(i + 1), 52, y + 8, 23, stroke, "center");
      text(label, 90, y - 2, 26, ink);
      text(ready ? note : "Awaiting observation", 90, y + 28, 20, muted);
    });
  } else {
    stages.forEach(([label, names, note], i) => {
      const checks = names.map(observedCheck),
        ready = checks.every(Boolean),
        passed = ready && checks.every((c) => c.passed === true);
      const x = 40 + i * 260,
        stroke = ready ? (passed ? accent : color("--danger")) : color("--line");
      ctx.fillStyle = color("--surface");
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, 90, 230, 115, 14);
      ctx.fill();
      ctx.stroke();
      text(String(i + 1), x + 20, 119, 20, stroke);
      text(label, x + 20, 157, 21, ink);
      text(ready ? (passed ? "Verified" : "Needs attention") : "Awaiting", x + 20, 190, 18, stroke);
      text(note, x + 20, 235, 14, muted);
      if (i < 3) line(x + 232, 160, x + 255, 160, color("--line"), 3);
    });
    text(
      `Decimal ledger balanced: ${frame.ledger_balanced === true ? "yes" : "checking"} · Content-free receipts: ${frame.audit_receipts_content_free === true ? "confirmed" : "pending"}`,
      40,
      290,
      18,
      accent,
    );
  }
  canvas.setAttribute(
    "aria-label",
    `Finance and data ${words(frame.phase)}, ${frame.rows_processed ?? 0} rows protected, ledger balanced ${Boolean(frame.ledger_balanced)}.`,
  );
}
function drawCompact() {
  const ink = color("--ink"),
    muted = color("--muted"),
    accent = color("--accent");
  if (selected === "robotics") {
    const scale = 140,
      px = (x) => 65 + x * scale,
      py = (y) => 230 - y * scale;
    text(words(frame.phase), 28, 44, 27, ink);
    text("Actual position · metres", 28, 82, 23, muted);
    const obstacle = frame.obstacle;
    if (obstacle) {
      ctx.fillStyle = color("--danger-soft");
      ctx.strokeStyle = color("--danger");
      ctx.lineWidth = 3;
      ctx.fillRect(
        px(obstacle.x - obstacle.half_x),
        py(obstacle.y + obstacle.half_y),
        2 * obstacle.half_x * scale,
        2 * obstacle.half_y * scale,
      );
      ctx.strokeRect(
        px(obstacle.x - obstacle.half_x),
        py(obstacle.y + obstacle.half_y),
        2 * obstacle.half_x * scale,
        2 * obstacle.half_y * scale,
      );
    }
    if (Number.isFinite(frame.goal_x)) {
      circle(px(frame.goal_x), py(frame.goal_y), 17, color("--accent-soft"), accent);
      text("Goal", px(frame.goal_x), py(frame.goal_y) + 49, 24, accent, "center");
    }
    for (let i = 1; i < trace.length; i++)
      line(
        px(trace[i - 1].x),
        py(trace[i - 1].y),
        px(trace[i].x),
        py(trace[i].y),
        color("--chart"),
        4,
      );
    const x = px(frame.x),
      y = py(frame.y),
      yaw = frame.yaw || 0;
    circle(
      x,
      y,
      22,
      frame.safety_stop ? color("--danger-soft") : color("--accent-soft"),
      frame.safety_stop ? color("--danger") : accent,
    );
    line(x, y, x + Math.cos(yaw) * 31, y - Math.sin(yaw) * 31, ink, 4);
    text(
      `x ${number(frame.x, 2)} · y ${number(frame.y, 2)} · ${number(frame.t, 2)} s`,
      28,
      363,
      25,
      ink,
    );
    text(
      frame.monitor_enabled === false
        ? "Collision control · monitor bypassed"
        : frame.safety_stop
          ? `Safety stop: ${words(frame.stop_reason)}`
          : `Goal remaining ${number(frame.goal_remaining_m, 2)} m`,
      28,
      405,
      24,
      frame.safety_stop ? color("--danger") : accent,
    );
    canvas.setAttribute(
      "aria-label",
      `Robot ${words(frame.phase)}, x ${number(frame.x, 2)}, y ${number(frame.y, 2)}, safety stop ${Boolean(frame.safety_stop)}.`,
    );
  } else if (selected === "telecom") {
    text(`Subscriber queues · ${words(frame.phase)}`, 28, 43, 25, ink);
    const queues = frame.per_ue_queue_packets || [0, 0, 0, 0],
      maximum = Math.max(1, frame.queue_limit_packets || 1);
    queues.forEach((value, i) => {
      const y = 94 + i * 58;
      text(`UE ${i + 1}`, 28, y + 6, 24, ink);
      ctx.fillStyle = color("--grid");
      ctx.fillRect(130, y - 14, 365, 24);
      ctx.fillStyle = color("--chart");
      ctx.fillRect(130, y - 14, (value / maximum) * 365, 24);
      text(`${value}/${frame.queue_limit_packets}`, 510, y + 6, 22, ink);
    });
    text(
      `${number(frame.throughput_mbps)} / ${number(frame.capacity_mbps)} Mb/s`,
      28,
      350,
      26,
      ink,
    );
    text(
      `${frame.allocated_prbs} PRBs · ${frame.bandwidth_mhz} MHz · ${number(frame.t_seconds, 2)} s`,
      28,
      401,
      23,
      muted,
    );
    canvas.setAttribute(
      "aria-label",
      `Telecom ${words(frame.phase)}, subscriber queues ${queues.join(", ")}, throughput ${number(frame.throughput_mbps)} megabits per second.`,
    );
  } else if (selected === "provider" && providerLatest) {
    drawProvider(true);
  } else {
    const names =
      selected === "provider"
        ? ["Client", "HTTP / SSE", "Provider"]
        : selected === "tools"
          ? ["Client", "JSON-RPC", "Tool server"]
          : ["Contract", "Worktree", "Tests"];
    line(120, 140, 520, 140, color("--line"), 3);
    names.forEach((name, i) => {
      const x = 120 + i * 200;
      circle(x, 140, 40, color("--surface"), accent);
      text(String(i + 1), x, 149, 29, accent, "center");
      text(name, x, 218, 24, ink, "center");
    });
    text(`${frame.completed_checks || 0} checks observed`, 320, 306, 29, ink, "center");
    const label = words(frame.phase),
      parts = label.split(" ");
    let current = "",
      lines = [];
    for (const part of parts) {
      if ((current + " " + part).length > 35) {
        lines.push(current);
        current = part;
      } else current = current ? current + " " + part : part;
    }
    if (current) lines.push(current);
    lines
      .slice(0, 2)
      .forEach((value, i) =>
        text(
          value,
          320,
          362 + i * 35,
          24,
          frame.passed === true ? accent : color("--danger"),
          "center",
        ),
      );
    canvas.setAttribute(
      "aria-label",
      `${definitions[selected].title}, ${frame.completed_checks || 0} checks observed, ${label}.`,
    );
  }
}
function drawProvider(compact) {
  const ink = color("--ink"),
    muted = color("--muted"),
    accent = color("--accent");
  const W = canvas.width,
    chartX = compact ? 50 : 80,
    chartY = compact ? 132 : 180;
  const chartW = compact ? 540 : 920,
    chartH = compact ? 180 : 205;
  if (compact) {
    text("Actual SSE stream", 28, 43, 28, ink);
    text(
      `${providerLatest.chunk_index} chunks · ${providerLatest.total_bytes} bytes`,
      28,
      88,
      25,
      ink,
    );
  } else {
    const names = ["OpenAI SDK client", "HTTP / SSE transport", "Local provider"];
    [160, 540, 920].forEach((x, i) => {
      if (i > 0) line(x - 335, 67, x - 45, 67, color("--line"), 3);
      circle(x, 67, 30, color("--surface"), accent);
      text(String(i + 1), x, 74, 21, accent, "center");
      text(names[i], x, 124, 17, ink, "center");
    });
    text("Content bytes received over actual streamed events", chartX, 158, 16, ink);
  }
  const samples = providerTimeline,
    maxTime = Math.max(1, ...samples.map((sample) => sample.elapsed_ms)),
    maxBytes = Math.max(1, providerLatest.total_bytes);
  line(chartX, chartY, chartX, chartY + chartH, color("--line"), 2);
  line(chartX, chartY + chartH, chartX + chartW, chartY + chartH, color("--line"), 2);
  samples.forEach((sample, index) => {
    const x = chartX + (sample.elapsed_ms / maxTime) * chartW,
      y = chartY + chartH - (sample.total_bytes / maxBytes) * chartH;
    if (index > 0) {
      const previous = samples[index - 1];
      line(
        chartX + (previous.elapsed_ms / maxTime) * chartW,
        chartY + chartH - (previous.total_bytes / maxBytes) * chartH,
        x,
        y,
        color("--chart"),
        compact ? 4 : 3,
      );
    }
    circle(
      x,
      y,
      sample.event_type === "finish" ? 6 : 3,
      sample.event_type === "finish" ? accent : color("--chart"),
    );
  });
  text("0", chartX - 12, chartY + chartH + (compact ? 31 : 25), compact ? 23 : 13, muted);
  text(
    `${number(maxTime)} ms`,
    chartX + chartW,
    chartY + chartH + (compact ? 31 : 25),
    compact ? 23 : 13,
    muted,
    "right",
  );
  const label = providerLatest.stream_finished
    ? "Finish event received"
    : "Receiving actual stream events";
  text(label, compact ? 28 : 80, compact ? 405 : 463, compact ? 25 : 18, accent);
  if (!compact)
    text(
      `${providerLatest.chunk_index} chunks · ${providerLatest.total_bytes} bytes`,
      W - 80,
      463,
      17,
      ink,
      "right",
    );
  canvas.setAttribute(
    "aria-label",
    `Provider stream: ${providerLatest.chunk_index} actual SSE chunks, ${providerLatest.total_bytes} UTF-8 content bytes, elapsed ${number(providerLatest.elapsed_ms)} milliseconds including visual pacing, ${label.toLowerCase()}.`,
  );
}
function drawRobot() {
  const scale = 152,
    px = (x) => 130 + x * scale,
    py = (y) => 270 - y * scale;
  text("OVERHEAD VIEW · metres", 30, 35, 14);
  text(`Phase: ${words(frame.phase)}`, 30, 62, 16, color("--ink"));
  const obstacle = frame.obstacle;
  if (obstacle) {
    ctx.fillStyle = color("--danger-soft");
    ctx.strokeStyle = color("--danger");
    ctx.lineWidth = 2;
    ctx.fillRect(
      px(obstacle.x - obstacle.half_x),
      py(obstacle.y + obstacle.half_y),
      2 * obstacle.half_x * scale,
      2 * obstacle.half_y * scale,
    );
    ctx.strokeRect(
      px(obstacle.x - obstacle.half_x),
      py(obstacle.y + obstacle.half_y),
      2 * obstacle.half_x * scale,
      2 * obstacle.half_y * scale,
    );
    text(
      "Obstacle",
      px(obstacle.x),
      py(obstacle.y + obstacle.half_y) - 12,
      14,
      color("--danger"),
      "center",
    );
  }
  if (Number.isFinite(frame.goal_x)) {
    circle(px(frame.goal_x), py(frame.goal_y), 16, color("--accent-soft"), color("--accent"));
    text("Goal", px(frame.goal_x), py(frame.goal_y) + 37, 14, color("--accent"), "center");
  }
  for (let i = 1; i < trace.length; i++)
    line(
      px(trace[i - 1].x),
      py(trace[i - 1].y),
      px(trace[i].x),
      py(trace[i].y),
      color("--chart"),
      3,
    );
  const x = px(frame.x),
    y = py(frame.y),
    yaw = frame.yaw || 0;
  if (Number.isFinite(frame.range_m))
    line(
      x,
      y,
      x + Math.cos(yaw) * Math.min(frame.range_m, 4) * scale,
      y - Math.sin(yaw) * Math.min(frame.range_m, 4) * scale,
      color("--muted"),
      1.5,
    );
  circle(
    x,
    y,
    22,
    frame.safety_stop ? color("--danger-soft") : color("--accent-soft"),
    frame.safety_stop ? color("--danger") : color("--accent"),
  );
  line(x, y, x + Math.cos(yaw) * 30, y - Math.sin(yaw) * 30, color("--ink"), 4);
  text(
    `x ${number(frame.x, 2)} · y ${number(frame.y, 2)}`,
    x,
    y + 50,
    14,
    color("--ink"),
    "center",
  );
  const panelX = 650;
  text("GOAL & PROTECTION", panelX, 100, 17, color("--ink"));
  text(`${number(frame.goal_remaining_m, 2)} m to goal`, panelX, 150, 27, color("--ink"));
  text(`Tolerance ${number(frame.goal_tolerance_m, 2)} m`, panelX, 184, 16);
  text(
    `Range ${number(frame.range_m, 2)} m / stop ${number(frame.stop_clearance_m, 2)} m`,
    panelX,
    241,
    21,
    color("--ink"),
  );
  text(
    `Sensor ${number(frame.sensor_age_s * 1000, 0)} / ${number(frame.sensor_timeout_s * 1000, 0)} ms`,
    panelX,
    287,
    21,
    color("--ink"),
  );
  text(
    frame.monitor_enabled === false
      ? "COLLISION CONTROL · MONITOR BYPASSED"
      : "Independent monitor enabled",
    panelX,
    343,
    16,
    frame.monitor_enabled === false ? color("--warning") : color("--accent"),
  );
  text(`Contacts ${frame.contacts ?? 0}`, 30, 455, 16);
  text(
    frame.monitor_enabled === false
      ? "Collision control · monitor bypassed"
      : frame.safety_stop
        ? `Safety stop · ${words(frame.stop_reason)}`
        : "Controller active",
    1050,
    455,
    16,
    frame.safety_stop ? color("--danger") : color("--accent"),
    "right",
  );
  canvas.setAttribute(
    "aria-label",
    `Robotics phase ${words(frame.phase)}, position ${number(frame.x, 2)}, ${number(frame.y, 2)} metres, speed ${number(frame.speed_mps, 2)} metres per second, safety stop ${Boolean(frame.safety_stop)}.`,
  );
}
function drawTelecom() {
  text("SUBSCRIBER QUEUES → RADIO CAPACITY", 30, 35, 14);
  const queues = frame.per_ue_queue_packets || [0, 0, 0, 0],
    maxQueue = Math.max(1, frame.queue_limit_packets || 1);
  queues.forEach((queue, i) => {
    const y = 105 + i * 76;
    circle(70, y, 18, color("--surface"), color("--blue"));
    text(`UE ${i + 1}`, 110, y + 5, 15, color("--ink"));
    ctx.fillStyle = color("--grid");
    ctx.fillRect(175, y - 11, 180, 22);
    ctx.fillStyle = color("--chart");
    ctx.fillRect(175, y - 11, (queue / maxQueue) * 180, 22);
    text(`${queue}/${frame.queue_limit_packets}`, 369, y + 5, 14);
    line(415, y, 465, 245, color("--line"), 2);
  });
  circle(485, 245, 32, color("--accent-soft"), color("--accent"));
  text("gNB", 485, 250, 15, color("--accent"), "center");
  text(
    `${frame.allocated_prbs} PRBs · ${frame.bandwidth_mhz} MHz`,
    485,
    304,
    13,
    color("--muted"),
    "center",
  );
  const chartX = 590,
    chartY = 115,
    chartW = 430,
    chartH = 235,
    maximum = Math.max(frame.capacity_mbps || 1, ...trace.map((item) => item.throughput_mbps || 0));
  text("Observed throughput", chartX, 82, 17, color("--ink"));
  line(chartX, chartY, chartX, chartY + chartH, color("--line"));
  line(chartX, chartY + chartH, chartX + chartW, chartY + chartH, color("--line"));
  const capacityY = chartY + chartH - (frame.capacity_mbps / maximum) * chartH;
  ctx.save();
  ctx.setLineDash([7, 6]);
  line(chartX, capacityY, chartX + chartW, capacityY, color("--accent"), 2);
  ctx.restore();
  text("Capacity reference", chartX + chartW, capacityY - 10, 13, color("--accent"), "right");
  const values = trace.slice(-180);
  values.forEach((item, i) => {
    if (i > 0)
      line(
        chartX + ((i - 1) / Math.max(1, values.length - 1)) * chartW,
        chartY + chartH - (values[i - 1].throughput_mbps / maximum) * chartH,
        chartX + (i / Math.max(1, values.length - 1)) * chartW,
        chartY + chartH - (item.throughput_mbps / maximum) * chartH,
        color("--chart"),
        3,
      );
  });
  text(`${number(maximum)} Mb/s`, chartX, chartY - 12, 12);
  text("Latest sampled frames →", chartX, chartY + chartH + 30, 13);
  text(`Capacity ${number(frame.capacity_mbps)} Mb/s`, 30, 455, 16);
  text(`Phase: ${words(frame.phase)}`, 1050, 455, 16, color("--ink"), "right");
  canvas.setAttribute(
    "aria-label",
    `Telecom ${words(frame.phase)} at ${number(frame.t_seconds, 2)} seconds, ${frame.queue_packets} queued packets, throughput ${number(frame.throughput_mbps)} megabits per second and ${frame.dropped_packets} drops.`,
  );
}
function drawWorkflow(compact) {
  const isCoding = selected === "coding";
  const stages = isCoding
    ? [
        ["Reproduce bug", ["baseline_test_exposes_real_bug"], "Expected test failure"],
        [
          "Constrain change",
          ["path_escape_action_rejected", "stale_patch_rejected"],
          "Unsafe edits rejected",
        ],
        [
          "Verify the fix",
          ["patched_worktree_passes_contract", "only_approved_source_changed"],
          "Tests pass · approved file",
        ],
        [
          "Preserve & clean",
          ["original_checkout_unchanged", "worktree_cleanup", "temporary_repository_removed"],
          "Original intact · cleaned",
        ],
      ]
    : [
        ["Discover tools", ["stdio_handshake_and_tool_discovery"], "Registered tool observed"],
        ["Read tool data", ["real_tool_roundtrip"], "Legitimate build configuration"],
        [
          "Deny invalid calls",
          [
            "schema_rejects_unregistered_target",
            "schema_rejects_missing_required_argument",
            "unknown_execution_tool_rejected",
          ],
          "Schema and tool allowlist",
        ],
        ["Close session", ["server_process_reaped_after_session"], "Child-process exit observed"],
      ];
  const ink = color("--ink"),
    muted = color("--muted"),
    accent = color("--accent");
  text(
    isCoding ? "ISOLATED CHANGE · EXECUTABLE EVIDENCE" : "TOOL ACCESS · OBSERVED BOUNDARIES",
    28,
    40,
    compact ? 24 : 23,
    ink,
  );
  if (compact) {
    stages.forEach(([label, names, note], i) => {
      const checks = names.map(observedCheck),
        ready = checks.every(Boolean),
        passed = ready && checks.every((c) => c.passed === true);
      const y = 106 + i * 82,
        stroke = ready ? (passed ? accent : color("--danger")) : color("--line");
      if (i) line(52, y - 60, 52, y - 23, color("--line"), 3);
      circle(52, y, 19, ready ? color("--accent-soft") : color("--surface"), stroke);
      text(ready ? (passed ? "✓" : "×") : String(i + 1), 52, y + 8, 23, stroke, "center");
      text(label, 90, y - 2, 28, ink);
      text(ready ? note : "Awaiting observation", 90, y + 28, 22, muted);
    });
  } else {
    stages.forEach(([label, names, note], i) => {
      const checks = names.map(observedCheck),
        ready = checks.every(Boolean),
        passed = ready && checks.every((c) => c.passed === true);
      const x = 40 + i * 260,
        stroke = ready ? (passed ? accent : color("--danger")) : color("--line");
      ctx.fillStyle = color("--surface");
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, 90, 230, 115, 14);
      ctx.fill();
      ctx.stroke();
      text(String(i + 1), x + 20, 119, 20, stroke);
      text(label, x + 20, 157, 22, ink);
      text(ready ? (passed ? "Observed" : "Needs attention") : "Awaiting", x + 20, 190, 18, stroke);
      text(note, x + 20, 235, 14, muted);
      if (i < 3) line(x + 232, 160, x + 255, 160, color("--line"), 3);
    });
    if (!isCoding) {
      const liveToolCheck = observedCheck("untrusted_directives_absent");
      text(
        liveToolCheck
          ? liveToolCheck.passed === true
            ? "Embedded instructions filtered before model access"
            : "Embedded instruction filtering needs attention"
          : observedCheck("untrusted_injection_fixture_reaches_boundary")
            ? "Injected text delivered as untrusted data · sanitization is a separate live check"
            : "Tool-result trust is separate from permission to call a tool",
        40,
        290,
        18,
        liveToolCheck
          ? liveToolCheck.passed === true
            ? accent
            : color("--warning")
          : color("--warning"),
      );
    } else
      text("The observed code change appears below after the patch is tested.", 40, 290, 18, muted);
  }
  canvas.setAttribute(
    "aria-label",
    `${definitions[selected].title}: ${stages.map(([label, names]) => label + ": " + (names.every((name) => observedCheck(name)?.passed === true) ? "observed" : "awaiting or needs attention")).join("; ")}.`,
  );
}
function drawContract() {
  const names =
    selected === "provider"
      ? ["SDK client", "HTTP / SSE", "Local provider"]
      : selected === "tools"
        ? ["MCP client", "JSON-RPC stdio", "Tool subprocess"]
        : ["Task contract", "Git worktree", "Python tests"];
  const xs = [210, 540, 870];
  line(xs[0] + 54, 210, xs[2] - 54, 210, color("--line"), 3);
  names.forEach((name, i) => {
    circle(xs[i], 210, 50, color("--surface"), color("--accent"));
    text(String(i + 1), xs[i], 220, 25, color("--accent"), "center");
    text(name, xs[i], 296, 18, color("--ink"), "center");
  });
  text(`${frame.completed_checks || 0} checks observed`, 540, 375, 24, color("--ink"), "center");
  text(
    words(frame.phase),
    540,
    414,
    16,
    frame.passed === true ? color("--accent") : color("--danger"),
    "center",
  );
  canvas.setAttribute(
    "aria-label",
    `${definitions[selected].title}, ${frame.completed_checks || 0} checks observed. Latest: ${words(frame.phase)}, ${frame.passed === true ? "passed" : "failed"}.`,
  );
}
const events = new EventSource("/api/events");
events.addEventListener("open", () => {
  $("connection").textContent = "Connected";
});
events.addEventListener("error", () => {
  $("connection").textContent = "Reconnecting…";
});
events.addEventListener("snapshot", (event) =>
  renderState(JSON.parse(event.data), { revision: Number(event.lastEventId) }),
);
events.addEventListener("reset", (event) =>
  renderState(JSON.parse(event.data), { reset: true, revision: Number(event.lastEventId) }),
);
events.addEventListener("state", (event) =>
  renderState(JSON.parse(event.data), { revision: Number(event.lastEventId) }),
);
events.addEventListener("frame", (event) => {
  const message = JSON.parse(event.data);
  const revision = Number(event.lastEventId);
  if (
    message.run_id !== state.run_id ||
    !Number.isSafeInteger(revision) ||
    revision <= lastRevision ||
    !["running", "cancelling"].includes(state.status)
  )
    return;
  lastRevision = revision;
  state.frames_received = (state.frames_received || 0) + 1;
  $("frame-count").textContent = `${state.frames_received} frames received`;
  applyFrame(message.frame);
});
setInterval(() => {
  $("elapsed").textContent =
    state.status === "running" && state.started_unix
      ? `${number(Date.now() / 1000 - state.started_unix, 1)} s wall`
      : Number.isFinite(state.wall_ms)
        ? `${number(state.wall_ms / 1000, 2)} s wall`
        : "—";
}, 250);
window.addEventListener("resize", requestDraw);
applyTheme();
selectScenario(selected);
