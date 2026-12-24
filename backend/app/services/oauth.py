import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional
from urllib.parse import urlencode

import httpx
from sqlalchemy.orm import Session

from app.config import settings
from app.models import OAuthSession
from app.schemas import PrivateAnalyticsPoint, PrivateAnalyticsResponse


GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
YT_ANALYTICS_URL = "https://youtubeanalytics.googleapis.com/v2/reports"
YT_CHANNELS_URL = "https://www.googleapis.com/youtube/v3/channels"

SCOPES = [
    "https://www.googleapis.com/auth/yt-analytics.readonly",
    "https://www.googleapis.com/auth/youtube.readonly",
]


def is_oauth_configured() -> bool:
    return bool(settings.google_client_id and settings.google_client_secret)


def build_oauth_login_url(state: str) -> str:
    params = {
        "client_id": settings.google_client_id,
        "redirect_uri": settings.google_redirect_uri,
        "response_type": "code",
        "scope": " ".join(SCOPES),
        "access_type": "offline",
        "prompt": "consent",
        "state": state,
    }
    return f"{GOOGLE_AUTH_URL}?{urlencode(params)}"


async def exchange_code_for_session(code: str, db: Session) -> OAuthSession:
    async with httpx.AsyncClient() as client:
        token_resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "redirect_uri": settings.google_redirect_uri,
                "grant_type": "authorization_code",
            },
            timeout=15.0,
        )
        token_resp.raise_for_status()
        tokens = token_resp.json()

        access_token = tokens["access_token"]
        refresh_token = tokens.get("refresh_token")
        expires_in = int(tokens.get("expires_in", 3600))
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=expires_in)

        # Fetch owner's channel info
        ch_resp = await client.get(
            YT_CHANNELS_URL,
            params={"part": "snippet", "mine": "true"},
            headers={"Authorization": f"Bearer {access_token}"},
            timeout=15.0,
        )
        channel_id = None
        channel_title = None
        if ch_resp.status_code == 200:
            items = ch_resp.json().get("items", [])
            if items:
                channel_id = items[0]["id"]
                channel_title = items[0]["snippet"]["title"]

        session_id = secrets.token_urlsafe(32)
        oauth_row = OAuthSession(
            session_id=session_id,
            access_token=access_token,
            refresh_token=refresh_token,
            expires_at=expires_at,
            channel_id=channel_id,
            channel_title=channel_title,
        )
        db.add(oauth_row)
        db.commit()
        db.refresh(oauth_row)
        return oauth_row


async def _ensure_valid_token(oauth_row: OAuthSession, db: Session) -> str:
    now = datetime.now(timezone.utc)
    exp = oauth_row.expires_at
    if exp and exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)

    if exp and exp > now + timedelta(minutes=2):
        return oauth_row.access_token

    if not oauth_row.refresh_token:
        return oauth_row.access_token

    async with httpx.AsyncClient() as client:
        resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "refresh_token": oauth_row.refresh_token,
                "grant_type": "refresh_token",
            },
            timeout=15.0,
        )
        resp.raise_for_status()
        data = resp.json()
        oauth_row.access_token = data["access_token"]
        oauth_row.expires_at = now + timedelta(seconds=int(data.get("expires_in", 3600)))
        db.commit()
        return oauth_row.access_token


async def fetch_private_analytics(
    session_id: Optional[str],
    db: Session,
    days: int = 28,
) -> PrivateAnalyticsResponse:
    if not session_id:
        return PrivateAnalyticsResponse(
            connected=False,
            date_range_days=days,
            message="Connect your YouTube channel via Google OAuth to view private watch time, average view duration, and daily subscriber gains.",
        )

    oauth_row = db.query(OAuthSession).filter(OAuthSession.session_id == session_id).first()
    if not oauth_row:
        return PrivateAnalyticsResponse(
            connected=False,
            date_range_days=days,
            message="OAuth session expired or disconnected. Please reconnect your channel.",
        )

    try:
        token = await _ensure_valid_token(oauth_row, db)
    except Exception as exc:
        return PrivateAnalyticsResponse(
            connected=False,
            date_range_days=days,
            message=f"Could not refresh OAuth token: {exc}",
        )

    end_date = datetime.now(timezone.utc).date()
    start_date = end_date - timedelta(days=days)

    async with httpx.AsyncClient() as client:
        resp = await client.get(
            YT_ANALYTICS_URL,
            params={
                "ids": "channel==MINE",
                "startDate": start_date.isoformat(),
                "endDate": end_date.isoformat(),
                "metrics": "views,estimatedMinutesWatched,averageViewDuration,subscribersGained,subscribersLost",
                "dimensions": "day",
                "sort": "day",
            },
            headers={"Authorization": f"Bearer {token}"},
            timeout=15.0,
        )
        if resp.status_code != 200:
            return PrivateAnalyticsResponse(
                connected=True,
                channel_id=oauth_row.channel_id,
                channel_title=oauth_row.channel_title,
                date_range_days=days,
                message=f"YouTube Analytics API returned status {resp.status_code}. Ensure YouTube Analytics API is enabled in Google Cloud Console.",
            )

        rows = resp.json().get("rows", [])

    points = [
        PrivateAnalyticsPoint(
            date=str(r[0]),
            views=int(r[1]),
            estimated_minutes_watched=int(r[2]),
            average_view_duration=float(r[3]),
            subscribers_gained=int(r[4]),
            subscribers_lost=int(r[5]),
        )
        for r in rows
    ]
    total_watch_hours = round(sum(p.estimated_minutes_watched for p in points) / 60.0, 1) if points else 0.0
    avg_dur = (
        round(sum(p.average_view_duration for p in points) / len(points), 1)
        if points
        else 0.0
    )
    net_subs = sum(p.subscribers_gained - p.subscribers_lost for p in points) if points else 0

    return PrivateAnalyticsResponse(
        connected=True,
        channel_id=oauth_row.channel_id,
        channel_title=oauth_row.channel_title,
        date_range_days=days,
        total_watch_time_hours=total_watch_hours,
        avg_view_duration_seconds=avg_dur,
        net_subscribers_gained=net_subs,
        daily_metrics=points,
    )
