from datetime import datetime, timedelta, timezone


def make_lead(client, **overrides):
    body = {"company_name": "Acme Corp", "deal_value_inr": 200000, "contacts": [{"name": "Asha", "is_decision_maker": True}]}
    body.update(overrides)
    r = client.post("/api/v1/sales/leads", json=body)
    assert r.status_code == 201, r.text
    return r.json()


def test_health(client):
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["database"] is True


def test_create_get_update_delete_lead(client):
    lead = make_lead(client)
    assert lead["stage"] == "new"
    assert lead["contacts"][0]["name"] == "Asha"

    r = client.patch(f"/api/v1/sales/leads/{lead['id']}", json={"stage": "discovery", "deal_value_inr": 250000})
    assert r.status_code == 200
    assert r.json()["stage"] == "discovery"
    assert r.json()["deal_value_inr"] == 250000

    assert client.get("/api/v1/sales/leads", params={"stage": "discovery"}).json()[0]["id"] == lead["id"]
    assert client.get("/api/v1/sales/leads", params={"search": "acme"}).json()
    assert client.delete(f"/api/v1/sales/leads/{lead['id']}").status_code == 204
    assert client.get(f"/api/v1/sales/leads/{lead['id']}").status_code == 404


def test_validation_rejects_bad_input(client):
    assert client.post("/api/v1/sales/leads", json={"company_name": ""}).status_code == 422
    assert client.post("/api/v1/sales/leads", json={"company_name": "X", "deal_value_inr": -5}).status_code == 422


def test_interaction_updates_last_contact_and_staleness(client):
    lead = make_lead(client)
    old = (datetime.now(timezone.utc) - timedelta(days=5)).isoformat()
    r = client.post(f"/api/v1/sales/leads/{lead['id']}/interactions", json={"type": "call", "summary": "Intro", "occurred_at": old})
    assert r.status_code == 201
    detail = client.get(f"/api/v1/sales/leads/{lead['id']}").json()
    assert detail["days_since_contact"] == 5
    assert detail["is_stale"] is True
    assert len(detail["interactions"]) == 1

    # A note doesn't count as contact
    client.post(f"/api/v1/sales/leads/{lead['id']}/interactions", json={"type": "note", "summary": "Thinking"})
    assert client.get(f"/api/v1/sales/leads/{lead['id']}").json()["is_stale"] is True


def test_pipeline_summary(client):
    make_lead(client, company_name="A", deal_value_inr=100000)
    b = make_lead(client, company_name="B", deal_value_inr=300000)
    c = make_lead(client, company_name="C", deal_value_inr=50000)
    client.patch(f"/api/v1/sales/leads/{b['id']}", json={"stage": "won"})
    client.patch(f"/api/v1/sales/leads/{c['id']}", json={"stage": "lost"})
    s = client.get("/api/v1/sales/pipeline/summary").json()
    assert s["open_leads"] == 1
    assert s["open_pipeline_value_inr"] == 100000
    assert s["won_count"] == 1 and s["lost_count"] == 1
    assert s["win_rate"] == 0.5


def test_workspace_settings(client):
    r = client.put("/api/v1/workspace/settings", json={"name": "Pruthivi Labs", "tone_of_voice": "Warm and direct"})
    assert r.status_code == 200
    body = client.get("/api/v1/workspace/settings").json()
    assert body["name"] == "Pruthivi Labs"
    assert body["tone_of_voice"] == "Warm and direct"
    assert body["services"]  # defaults kept
