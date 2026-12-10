"""Run with: pip install pytest && pytest (from services/vanna)"""

import asyncio
import json

import httpx
import pytest

import vanna_service
from vanna_service import DEFAULT_GROQ_MODEL, VannaService, ensure_read_only


@pytest.mark.parametrize("sql", [
    "SELECT COUNT(*) FROM invoices;",
    "with t as (select 1 as n) select n from t",
    "SELECT\n  name\nFROM vendors",
])
def test_allows_single_read_queries(sql):
    assert not ensure_read_only(sql).endswith(";")


@pytest.mark.parametrize("sql", [
    "",
    "DELETE FROM invoices",
    "DROP TABLE invoices",
    "SELECT 1; DELETE FROM invoices",
    "COMMIT; DROP TABLE invoices",
])
def test_rejects_everything_else(sql):
    with pytest.raises(ValueError):
        ensure_read_only(sql)


def ask_groq(monkeypatch, content):
    """Run generate_sql against a fake Groq API; return the SQL and the request body."""
    sent = {}

    def handler(request):
        sent.update(json.loads(request.content))
        return httpx.Response(200, json={"choices": [{"message": {"content": content}}]})

    real_client = httpx.AsyncClient
    monkeypatch.setattr(
        vanna_service.httpx,
        "AsyncClient",
        lambda: real_client(transport=httpx.MockTransport(handler)),
    )
    service = VannaService("test-key", "postgresql://user:pass@localhost/test")
    service.schema_context = service._build_schema_context()
    return asyncio.run(service.generate_sql("How many invoices are there?")), sent


def test_uses_supported_model_and_strips_markdown(monkeypatch):
    monkeypatch.delenv("GROQ_MODEL", raising=False)
    sql, sent = ask_groq(monkeypatch, "```sql\nSELECT COUNT(*) FROM invoices\n```")
    assert sql == "SELECT COUNT(*) FROM invoices"
    assert sent["model"] == DEFAULT_GROQ_MODEL
    assert sent["include_reasoning"] is False


def test_model_can_be_changed_without_code(monkeypatch):
    monkeypatch.setenv("GROQ_MODEL", "some/other-model")
    _, sent = ask_groq(monkeypatch, "SELECT 1")
    assert sent["model"] == "some/other-model"
    assert "reasoning_effort" not in sent
