import secrets
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse, Response
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db, init_db
from app.models import OAuthSession
from app.schemas import (
    ChannelAnalyticsResponse,
    CompareChannelsResponse,
    PrivateAnalyticsResponse,
)
from app.services.analytics import build_channel_analytics
from app.services.demo_data import get_demo_analytics
from app.services.oauth import (
    build_oauth_login_url,
    exchange_code_for_session,
    fetch_private_analytics,
    is_oauth_configured,
)
from app.services.reports import generate_csv_report, generate_pdf_report
from app.services.youtube_api import YouTubeApiError, fetch_channel_and_videos


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="YouTube Analytics Pro API",
    version="1.0.0",
    description="Backend API for YouTube Channel Analytics, Shorts insights, Comparisons, and Reports.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "youtube_api_configured": bool(settings.youtube_api_key),
        "oauth_configured": is_oauth_configured(),
    }


@app.get("/api/analytics/demo", response_model=ChannelAnalyticsResponse)
def get_demo_channel_analytics(
    channel: str = Query(default="techcraft", description="Demo channel key ('techcraft' or 'devpulse')"),
):
    return get_demo_analytics(channel)


@app.get("/api/analytics/channel", response_model=ChannelAnalyticsResponse)
async def get_channel_analytics(
    query: str = Query(..., min_length=1, description="YouTube channel URL, @handle, or channel ID"),
    refresh: bool = Query(default=False, description="Bypass cache and fetch fresh data"),
    session_id: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    try:
        ch_raw, vids_raw, was_cached, cache_ts = await fetch_channel_and_videos(
            raw_query=query,
            db=db,
            max_videos=50,
            bypass_cache=refresh,
        )
    except YouTubeApiError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    private_connected = False
    if session_id:
        oauth_row = db.query(OAuthSession).filter(OAuthSession.session_id == session_id).first()
        if oauth_row and oauth_row.channel_id == ch_raw["id"]:
            private_connected = True

    return build_channel_analytics(
        channel_raw=ch_raw,
        videos_raw=vids_raw,
        db=db,
        is_demo=False,
        cached=was_cached,
        cache_timestamp=cache_ts,
        private_connected=private_connected,
    )


@app.get("/api/analytics/compare", response_model=CompareChannelsResponse)
async def compare_channels(
    channel_a: str = Query(..., min_length=1),
    channel_b: str = Query(..., min_length=1),
    demo: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    if demo:
        data_a = get_demo_analytics(channel_a)
        data_b = get_demo_analytics(channel_b if channel_b != channel_a else "devpulse")
    else:
        try:
            ch_a, vids_a, c_a, ts_a = await fetch_channel_and_videos(channel_a, db=db, max_videos=50)
            ch_b, vids_b, c_b, ts_b = await fetch_channel_and_videos(channel_b, db=db, max_videos=50)
        except YouTubeApiError as exc:
            raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

        data_a = build_channel_analytics(ch_a, vids_a, db=db, is_demo=False, cached=c_a, cache_timestamp=ts_a)
        data_b = build_channel_analytics(ch_b, vids_b, db=db, is_demo=False, cached=c_b, cache_timestamp=ts_b)

    summary = []
    if data_a.kpis.total_subscribers >= data_b.kpis.total_subscribers:
        summary.append(
            f"{data_a.channel.title} leads in subscribers ({data_a.kpis.total_subscribers:,} vs {data_b.kpis.total_subscribers:,})."
        )
    else:
        summary.append(
            f"{data_b.channel.title} leads in subscribers ({data_b.kpis.total_subscribers:,} vs {data_a.kpis.total_subscribers:,})."
        )

    if data_a.kpis.engagement_rate >= data_b.kpis.engagement_rate:
        summary.append(
            f"{data_a.channel.title} achieves a higher engagement rate ({data_a.kpis.engagement_rate:.2f}% vs {data_b.kpis.engagement_rate:.2f}%)."
        )
    else:
        summary.append(
            f"{data_b.channel.title} achieves a higher engagement rate ({data_b.kpis.engagement_rate:.2f}% vs {data_a.kpis.engagement_rate:.2f}%)."
        )

    if data_a.kpis.avg_views_per_video >= data_b.kpis.avg_views_per_video:
        summary.append(
            f"{data_a.channel.title} averages more views per recent upload ({int(data_a.kpis.avg_views_per_video):,} vs {int(data_b.kpis.avg_views_per_video):,})."
        )
    else:
        summary.append(
            f"{data_b.channel.title} averages more views per recent upload ({int(data_b.kpis.avg_views_per_video):,} vs {int(data_a.kpis.avg_views_per_video):,})."
        )

    return CompareChannelsResponse(
        channel_a=data_a,
        channel_b=data_b,
        comparison_summary=summary,
    )


@app.get("/api/oauth/status")
def oauth_status(session_id: Optional[str] = Query(default=None), db: Session = Depends(get_db)):
    configured = is_oauth_configured()
    if not session_id:
        return {"configured": configured, "connected": False, "channel_id": None, "channel_title": None}
    row = db.query(OAuthSession).filter(OAuthSession.session_id == session_id).first()
    if not row:
        return {"configured": configured, "connected": False, "channel_id": None, "channel_title": None}
    return {
        "configured": configured,
        "connected": True,
        "channel_id": row.channel_id,
        "channel_title": row.channel_title,
    }


@app.get("/api/oauth/login")
def oauth_login():
    if not is_oauth_configured():
        raise HTTPException(
            status_code=503,
            detail="Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.",
        )
    state = secrets.token_urlsafe(16)
    return {"auth_url": build_oauth_login_url(state)}


@app.get("/api/oauth/callback")
async def oauth_callback(code: str, db: Session = Depends(get_db)):
    if not is_oauth_configured():
        raise HTTPException(status_code=503, detail="Google OAuth is not configured.")
    try:
        oauth_row = await exchange_code_for_session(code, db)
    except Exception as exc:
        return RedirectResponse(url=f"{settings.frontend_url}?oauth_error={str(exc)}")
    return RedirectResponse(url=f"{settings.frontend_url}?oauth_session={oauth_row.session_id}")


@app.post("/api/oauth/disconnect")
def oauth_disconnect(session_id: str = Query(...), db: Session = Depends(get_db)):
    row = db.query(OAuthSession).filter(OAuthSession.session_id == session_id).first()
    if row:
        db.delete(row)
        db.commit()
    return {"disconnected": True}


@app.get("/api/analytics/private", response_model=PrivateAnalyticsResponse)
async def get_private_analytics(
    session_id: Optional[str] = Query(default=None),
    days: int = Query(default=28, ge=7, le=90),
    db: Session = Depends(get_db),
):
    return await fetch_private_analytics(session_id=session_id, db=db, days=days)


@app.get("/api/reports/csv")
async def download_csv_report(
    query: str = Query(default="techcraft"),
    demo: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    if demo:
        data = get_demo_analytics(query)
    else:
        try:
            ch_raw, vids_raw, was_cached, cache_ts = await fetch_channel_and_videos(query, db=db)
        except YouTubeApiError as exc:
            raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
        data = build_channel_analytics(ch_raw, vids_raw, db=db, is_demo=False, cached=was_cached, cache_timestamp=cache_ts)

    csv_bytes = generate_csv_report(data)
    safe_name = "".join(c if c.isalnum() else "_" for c in data.channel.title).strip("_") or "channel"
    return Response(
        content=csv_bytes,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}_analytics_report.csv"'},
    )


@app.get("/api/reports/pdf")
async def download_pdf_report(
    query: str = Query(default="techcraft"),
    demo: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    if demo:
        data = get_demo_analytics(query)
    else:
        try:
            ch_raw, vids_raw, was_cached, cache_ts = await fetch_channel_and_videos(query, db=db)
        except YouTubeApiError as exc:
            raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
        data = build_channel_analytics(ch_raw, vids_raw, db=db, is_demo=False, cached=was_cached, cache_timestamp=cache_ts)

    pdf_bytes = generate_pdf_report(data)
    safe_name = "".join(c if c.isalnum() else "_" for c in data.channel.title).strip("_") or "channel"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}_analytics_report.pdf"'},
    )
