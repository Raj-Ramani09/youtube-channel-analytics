from fastapi.testclient import TestClient

from app.main import app
from app.services.youtube_api import extract_channel_query, parse_iso8601_duration


client = TestClient(app)


def test_extract_channel_query_variants():
    assert extract_channel_query("UC_x5XG1OV2P6uZZ5FSM9Ttw") == ("id", "UC_x5XG1OV2P6uZZ5FSM9Ttw")
    assert extract_channel_query("@mkbhd") == ("handle", "@mkbhd")
    assert extract_channel_query("https://www.youtube.com/@veritasium") == ("handle", "@veritasium")
    assert extract_channel_query("https://youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw") == (
        "id",
        "UC_x5XG1OV2P6uZZ5FSM9Ttw",
    )


def test_parse_iso8601_duration():
    assert parse_iso8601_duration("PT45S") == 45
    assert parse_iso8601_duration("PT12M5S") == 725
    assert parse_iso8601_duration("PT1H2M3S") == 3723
    assert parse_iso8601_duration("") == 0


def test_health_endpoint():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"


def test_demo_analytics_endpoint():
    resp = client.get("/api/analytics/demo?channel=techcraft")
    assert resp.status_code == 200
    data = resp.json()
    assert data["availability"]["is_demo"] is True
    assert data["kpis"]["total_subscribers"] > 0
    assert data["content_mix"]["shorts_count"] > 0
    assert data["content_mix"]["long_form_count"] > 0
    assert len(data["videos"]) > 0
    assert any(v["is_outlier"] for v in data["videos"])


def test_compare_demo_endpoint():
    resp = client.get("/api/analytics/compare?channel_a=techcraft&channel_b=devpulse&demo=true")
    assert resp.status_code == 200
    data = resp.json()
    assert data["channel_a"]["channel"]["channel_id"] != data["channel_b"]["channel"]["channel_id"]
    assert len(data["comparison_summary"]) >= 2


def test_reports_csv_and_pdf_demo():
    csv_resp = client.get("/api/reports/csv?query=techcraft&demo=true")
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]
    assert b"Video ID" in csv_resp.content

    pdf_resp = client.get("/api/reports/pdf?query=techcraft&demo=true")
    assert pdf_resp.status_code == 200
    assert "application/pdf" in pdf_resp.headers["content-type"]
    assert pdf_resp.content.startswith(b"%PDF")
