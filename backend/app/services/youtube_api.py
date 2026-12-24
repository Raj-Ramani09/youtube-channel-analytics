import json
import re
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import httpx
from sqlalchemy.orm import Session

from app.config import settings
from app.models import ApiCache


YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3"


class YouTubeApiError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def parse_iso8601_duration(duration_str: str) -> int:
    """Convert ISO 8601 duration (e.g. PT1H2M15S) to total seconds."""
    if not duration_str:
        return 0
    match = re.match(
        r"^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$",
        duration_str.strip(),
    )
    if not match:
        return 0
    days, hours, minutes, seconds = [int(v) if v else 0 for v in match.groups()]
    return days * 86400 + hours * 3600 + minutes * 60 + seconds


def format_duration(seconds: int) -> str:
    if seconds < 0:
        seconds = 0
    hours, rem = divmod(seconds, 3600)
    minutes, secs = divmod(rem, 60)
    if hours > 0:
        return f"{hours}:{minutes:02d}:{secs:02d}"
    return f"{minutes}:{secs:02d}"


def extract_channel_query(raw_input: str) -> Tuple[str, str]:
    """
    Parse a YouTube channel URL, handle, or channel ID into (query_type, value).
    query_type is one of: 'id', 'handle', 'username', 'search'.
    """
    text = raw_input.strip()
    if not text:
        raise YouTubeApiError("Please enter a YouTube channel URL, @handle, or channel ID.", 400)

    # Direct Channel ID
    if re.fullmatch(r"UC[a-zA-Z0-9_-]{22}", text):
        return ("id", text)

    # Direct @handle
    if text.startswith("@"):
        return ("handle", text)

    # URL parsing
    if "youtube.com" in text or "youtu.be" in text:
        if not text.startswith(("http://", "https://")):
            text = "https://" + text
        parsed = urlparse(text)
        path_parts = [p for p in parsed.path.split("/") if p]
        if not path_parts:
            raise YouTubeApiError("Invalid YouTube URL. Include a channel handle, /channel/ID, or custom URL.", 400)

        first = path_parts[0]
        if first.startswith("@"):
            return ("handle", first)
        if first == "channel" and len(path_parts) >= 2:
            return ("id", path_parts[1])
        if first == "user" and len(path_parts) >= 2:
            return ("username", path_parts[1])
        if first == "c" and len(path_parts) >= 2:
            return ("search", path_parts[1])
        # e.g. youtube.com/mkbhd
        return ("search", first)

    # Fallback: treat plain text without spaces as handle/search
    if " " not in text and re.fullmatch(r"[a-zA-Z0-9._-]+", text):
        return ("handle", f"@{text}")
    return ("search", text)


def _get_cached(db: Session, cache_key: str) -> Optional[Dict[str, Any]]:
    row = db.query(ApiCache).filter(ApiCache.cache_key == cache_key).first()
    if not row:
        return None
    now = datetime.now(timezone.utc)
    expires_at = row.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        db.delete(row)
        db.commit()
        return None
    return json.loads(row.payload_json)


def _set_cached(db: Session, cache_key: str, payload: Dict[str, Any]) -> None:
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(seconds=settings.cache_ttl_seconds)
    row = db.query(ApiCache).filter(ApiCache.cache_key == cache_key).first()
    serialized = json.dumps(payload)
    if row:
        row.payload_json = serialized
        row.expires_at = expires_at
        row.created_at = now
    else:
        db.add(
            ApiCache(
                cache_key=cache_key,
                payload_json=serialized,
                expires_at=expires_at,
                created_at=now,
            )
        )
    db.commit()


async def _yt_get(client: httpx.AsyncClient, endpoint: str, params: Dict[str, Any]) -> Dict[str, Any]:
    if not settings.youtube_api_key:
        raise YouTubeApiError(
            "YOUTUBE_API_KEY is not configured on the server. Add it to .env or use Demo Mode.",
            status_code=503,
        )
    query_params = {**params, "key": settings.youtube_api_key}
    try:
        resp = await client.get(f"{YOUTUBE_API_BASE}/{endpoint}", params=query_params, timeout=15.0)
    except httpx.RequestError as exc:
        raise YouTubeApiError(f"Network error contacting YouTube API: {exc}", status_code=502) from exc

    if resp.status_code != 200:
        try:
            err_data = resp.json()
            err_msg = err_data.get("error", {}).get("message", resp.text)
            reasons = [e.get("reason") for e in err_data.get("error", {}).get("errors", [])]
            if "quotaExceeded" in reasons or "dailyLimitExceeded" in reasons:
                raise YouTubeApiError(
                    "YouTube Data API daily quota exceeded. Try again later or switch to Demo Mode.",
                    status_code=429,
                )
        except ValueError:
            err_msg = resp.text
        raise YouTubeApiError(f"YouTube API error ({resp.status_code}): {err_msg}", status_code=resp.status_code)

    return resp.json()


async def fetch_channel_and_videos(
    raw_query: str,
    db: Session,
    max_videos: int = 50,
    bypass_cache: bool = False,
) -> Tuple[Dict[str, Any], List[Dict[str, Any]], bool, Optional[datetime]]:
    """
    Resolve channel, fetch metadata + recent videos from YouTube Data API v3.
    Returns: (channel_item, video_items, was_cached, cache_timestamp)
    """
    query_type, query_val = extract_channel_query(raw_query)
    cache_key = f"yt_channel:{query_type}:{query_val.lower()}:{max_videos}"

    if not bypass_cache:
        cached = _get_cached(db, cache_key)
        if cached:
            ts = cached.get("cached_at")
            cached_dt = datetime.fromisoformat(ts) if ts else None
            return cached["channel"], cached["videos"], True, cached_dt

    async with httpx.AsyncClient() as client:
        channel_params: Dict[str, Any] = {
            "part": "snippet,statistics,contentDetails,brandingSettings",
        }
        if query_type == "id":
            channel_params["id"] = query_val
        elif query_type == "handle":
            channel_params["forHandle"] = query_val.lstrip("@")
        elif query_type == "username":
            channel_params["forUsername"] = query_val
        else:
            # Resolve via search
            search_data = await _yt_get(
                client,
                "search",
                {"part": "snippet", "q": query_val, "type": "channel", "maxResults": 1},
            )
            items = search_data.get("items", [])
            if not items:
                raise YouTubeApiError(f"No YouTube channel found matching '{raw_query}'.", 404)
            channel_params["id"] = items[0]["snippet"]["channelId"]

        ch_data = await _yt_get(client, "channels", channel_params)
        ch_items = ch_data.get("items", [])

        # Fallback: if handle lookup failed, try search
        if not ch_items and query_type == "handle":
            search_data = await _yt_get(
                client,
                "search",
                {"part": "snippet", "q": query_val, "type": "channel", "maxResults": 1},
            )
            s_items = search_data.get("items", [])
            if s_items:
                ch_data = await _yt_get(
                    client,
                    "channels",
                    {
                        "part": "snippet,statistics,contentDetails,brandingSettings",
                        "id": s_items[0]["snippet"]["channelId"],
                    },
                )
                ch_items = ch_data.get("items", [])

        if not ch_items:
            raise YouTubeApiError(f"YouTube channel '{raw_query}' was not found.", 404)

        channel_item = ch_items[0]
        uploads_playlist_id = (
            channel_item.get("contentDetails", {})
            .get("relatedPlaylists", {})
            .get("uploads")
        )

        video_items: List[Dict[str, Any]] = []
        if uploads_playlist_id:
            pl_data = await _yt_get(
                client,
                "playlistItems",
                {
                    "part": "contentDetails",
                    "playlistId": uploads_playlist_id,
                    "maxResults": min(max_videos, 50),
                },
            )
            video_ids = [
                item["contentDetails"]["videoId"]
                for item in pl_data.get("items", [])
                if item.get("contentDetails", {}).get("videoId")
            ]

            if video_ids:
                vids_data = await _yt_get(
                    client,
                    "videos",
                    {
                        "part": "snippet,statistics,contentDetails",
                        "id": ",".join(video_ids),
                    },
                )
                video_items = vids_data.get("items", [])

    now = datetime.now(timezone.utc)
    _set_cached(
        db,
        cache_key,
        {
            "channel": channel_item,
            "videos": video_items,
            "cached_at": now.isoformat(),
        },
    )
    return channel_item, video_items, False, now
