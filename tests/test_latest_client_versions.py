"""Verify all user-facing integration lab files point strictly to the latest tested clients."""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

LATEST_SDK_VERSION = "0.2.19"
LATEST_N8N_VERSION = "0.2.22"
LATEST_LAB_VERSION = "0.3.3"

MONITORED_FILES = (
    "README.md",
    "docs/sdk-snapshots.md",
    "docs/scenarios/rag.md",
    "docs/scenarios/tools.md",
    "compose.yaml",
    "typescript/README.md",
    "typescript/examples/multimodal-client.ts",
    "src/eigenscope_lab/assets/web/app.js",
    "THIRD_PARTY_NOTICES.md",
)

RETIRED_SDK_VERSION_RE = re.compile(r"\b0\.2\.(?:[0-9]|1[0-8])\b")


def test_lab_docs_and_examples_exclude_retired_sdk_versions_and_snapshot_tags() -> None:
    """Reject historical 0.2.0..0.2.18 SDK references and retired snapshot release URLs."""
    for rel_path in MONITORED_FILES:
        text = (ROOT / rel_path).read_text(encoding="utf-8")
        assert "releases/tag/sdk-" not in text, f"{rel_path} still links to retired sdk-* release"
        retired = RETIRED_SDK_VERSION_RE.findall(text)
        assert not retired, f"{rel_path} references retired SDK versions: {retired}"


def test_lab_pins_latest_n8n_sdk_and_lab_image_versions() -> None:
    """Check latest 0.2.19 SDK, 0.2.22 n8n node, and 0.3.3 lab container/client versions."""
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    snapshots = (ROOT / "docs/sdk-snapshots.md").read_text(encoding="utf-8")
    rag = (ROOT / "docs/scenarios/rag.md").read_text(encoding="utf-8")
    tools = (ROOT / "docs/scenarios/tools.md").read_text(encoding="utf-8")
    app_js = (ROOT / "src/eigenscope_lab/assets/web/app.js").read_text(encoding="utf-8")
    compose = (ROOT / "compose.yaml").read_text(encoding="utf-8")
    multimodal = (ROOT / "typescript/examples/multimodal-client.ts").read_text(encoding="utf-8")

    assert f"eigenscope-sdk=={LATEST_SDK_VERSION}" in readme
    assert f"n8n-nodes-eigenscope@{LATEST_N8N_VERSION}" in readme
    assert f"n8n-nodes-eigenscope@{LATEST_N8N_VERSION}" in snapshots
    assert f"n8n-nodes-eigenscope@{LATEST_N8N_VERSION}" in rag
    assert f"n8n-nodes-eigenscope@{LATEST_N8N_VERSION}" in tools
    assert f"@eigenscope/mcp-server@{LATEST_SDK_VERSION}" in tools
    assert f"@eigenscope/sdk@{LATEST_SDK_VERSION}" in app_js
    assert f"n8n-nodes-eigenscope@{LATEST_N8N_VERSION}" in app_js
    assert f"eigenscope-integration-lab:{LATEST_LAB_VERSION}" in compose
    assert f"EigenScope-Integration-Lab/{LATEST_LAB_VERSION}" in multimodal
