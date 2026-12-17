import os
import tempfile

os.environ["SCC_CONFIG"] = os.path.join(tempfile.mkdtemp(), "config.json")

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

client = TestClient(app)


def test_health():
    assert client.get("/health").json() == {"status": "ok"}


def test_settings_key_masked_and_kept():
    r = client.put("/api/settings", json={"gemini_api_key": "ABCDEFGH1234", "provider": "auto"})
    assert r.json()["gemini_api_key"] == "••••1234"
    masked = client.get("/api/settings").json()
    r2 = client.put("/api/settings", json=masked)
    assert r2.json()["has_gemini_key"] is True
    assert r2.json()["gemini_api_key"] == "••••1234"
