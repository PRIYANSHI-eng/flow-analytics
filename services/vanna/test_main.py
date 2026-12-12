"""Run with: pip install pytest && pytest (from services/vanna)"""

import importlib

import pytest
from fastapi.testclient import TestClient


class FakeService:
    model = "fake"

    def __init__(self, error=None):
        self.error = error

    async def ask(self, question):
        if self.error:
            raise self.error
        return {"sql": "SELECT 1", "results": [{"n": 1}]}


def load_app(monkeypatch, environment="production", key="secret-key", service=None):
    """Import main with the given settings; the startup hook (real DB) never runs."""
    monkeypatch.setenv("ENVIRONMENT", environment)
    if key is None:
        monkeypatch.delenv("VANNA_INTERNAL_KEY", raising=False)
    else:
        monkeypatch.setenv("VANNA_INTERNAL_KEY", key)
    import main
    main = importlib.reload(main)
    main.vanna_service = service or FakeService()
    return main, TestClient(main.app)


def ask(client, question="How many invoices?", key=None):
    headers = {"X-Internal-Key": key} if key is not None else {}
    return client.post("/ask", json={"question": question}, headers=headers)


def test_ask_needs_the_key(monkeypatch):
    _, client = load_app(monkeypatch)
    assert ask(client).status_code == 401
    assert ask(client, key="wrong").status_code == 401


def test_ask_works_with_the_key(monkeypatch):
    _, client = load_app(monkeypatch)
    response = ask(client, key="secret-key")
    assert response.status_code == 200
    assert response.json()["results"] == [{"n": 1}]


def test_production_without_a_key_stays_closed(monkeypatch):
    _, client = load_app(monkeypatch, key=None)
    assert ask(client, key="").status_code == 503


def test_development_without_a_key_is_open(monkeypatch):
    _, client = load_app(monkeypatch, environment="development", key=None)
    assert ask(client).status_code == 200


@pytest.mark.parametrize("question", ["", "x" * 501])
def test_rejects_empty_and_long_questions(monkeypatch, question):
    _, client = load_app(monkeypatch)
    assert ask(client, question, key="secret-key").status_code == 422


def test_docs_are_off_in_production(monkeypatch):
    _, client = load_app(monkeypatch)
    for path in ("/docs", "/openapi.json", "/train", "/generate-sql/test"):
        assert client.get(path).status_code == 404


def test_database_errors_are_not_shown(monkeypatch):
    _, client = load_app(monkeypatch, service=FakeService(RuntimeError('relation "secret_table" does not exist')))
    body = ask(client, key="secret-key").json()
    assert body["success"] is False
    assert "secret_table" not in body["error"]


def test_read_only_guard_message_is_shown(monkeypatch):
    message = "Only read-only questions about the data are allowed."
    _, client = load_app(monkeypatch, service=FakeService(ValueError(message)))
    assert ask(client, key="secret-key").json()["error"] == message
