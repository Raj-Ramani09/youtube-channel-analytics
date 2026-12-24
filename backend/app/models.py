from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, BigInteger, String, Text

from app.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class ChannelSnapshot(Base):
    """Stores point-in-time public channel statistics for real historical growth tracking."""
    __tablename__ = "channel_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    channel_id = Column(String(64), index=True, nullable=False)
    title = Column(String(255), nullable=False)
    subscriber_count = Column(BigInteger, nullable=False, default=0)
    view_count = Column(BigInteger, nullable=False, default=0)
    video_count = Column(Integer, nullable=False, default=0)
    recorded_at = Column(DateTime(timezone=True), default=utc_now, index=True, nullable=False)


class ApiCache(Base):
    """Persistent cache for YouTube API responses to minimize quota consumption."""
    __tablename__ = "api_cache"

    cache_key = Column(String(255), primary_key=True, index=True)
    payload_json = Column(Text, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class OAuthSession(Base):
    """Stores Google OAuth2 tokens for authorized channel owners."""
    __tablename__ = "oauth_sessions"

    session_id = Column(String(128), primary_key=True, index=True)
    access_token = Column(Text, nullable=False)
    refresh_token = Column(Text, nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    channel_id = Column(String(64), nullable=True)
    channel_title = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
