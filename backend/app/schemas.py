from datetime import datetime
from typing import List, Optional, Literal
from pydantic import BaseModel, Field


class ChannelInfo(BaseModel):
    channel_id: str
    title: str
    handle: Optional[str] = None
    description: str = ""
    custom_url: Optional[str] = None
    country: Optional[str] = None
    published_at: Optional[datetime] = None
    thumbnail_url: str = ""
    banner_url: Optional[str] = None
    hidden_subscriber_count: bool = False


class KpiMetrics(BaseModel):
    total_subscribers: int
    total_views: int
    total_videos: int
    analyzed_video_count: int
    avg_views_per_video: float
    median_views_per_video: float
    engagement_rate: float
    engagement_formula: str = "(Likes + Comments) / Views * 100 across analyzed recent videos"
    subscriber_delta: Optional[int] = None
    views_delta: Optional[int] = None
    comparison_note: Optional[str] = None


class VideoItem(BaseModel):
    video_id: str
    title: str
    description: str = ""
    thumbnail_url: str = ""
    published_at: datetime
    duration_seconds: int
    duration_formatted: str
    is_short: bool
    view_count: int
    like_count: int
    comment_count: int
    engagement_rate: float
    outlier_score: float
    is_outlier: bool
    performance_rank: int
    url: str


class ContentMix(BaseModel):
    shorts_count: int
    long_form_count: int
    shorts_views: int
    long_form_views: int
    shorts_avg_views: float
    long_form_avg_views: float
    shorts_engagement_rate: float
    long_form_engagement_rate: float
    shorts_share_pct: float
    long_form_share_pct: float


class PublishingFrequency(BaseModel):
    videos_per_week: float
    avg_days_between_uploads: Optional[float] = None
    most_active_day: Optional[str] = None
    last_upload_at: Optional[datetime] = None


class TimelinePoint(BaseModel):
    period: str
    views: int
    likes: int
    comments: int
    videos_published: int
    avg_engagement_rate: float


class SnapshotPoint(BaseModel):
    recorded_at: str
    subscriber_count: int
    view_count: int
    video_count: int


class PeriodComparison(BaseModel):
    current_label: str
    previous_label: str
    current_views: int
    previous_views: int
    views_change_pct: Optional[float] = None
    current_videos: int
    previous_videos: int
    current_avg_engagement: float
    previous_avg_engagement: float
    note: str


class AiInsights(BaseModel):
    summary: str
    strengths: List[str]
    suggestions: List[str]
    outlier_highlights: List[str]
    generated_at: datetime


class DataAvailability(BaseModel):
    is_demo: bool
    data_source: Literal["youtube_api_v3", "demo"]
    cached: bool = False
    cache_timestamp: Optional[datetime] = None
    historical_snapshots_count: int = 0
    has_historical_subscribers: bool = False
    private_analytics_connected: bool = False
    limitations: List[str] = Field(default_factory=list)


class ChannelAnalyticsResponse(BaseModel):
    channel: ChannelInfo
    kpis: KpiMetrics
    content_mix: ContentMix
    publishing_frequency: PublishingFrequency
    videos: List[VideoItem]
    daily_timeline: List[TimelinePoint]
    weekly_timeline: List[TimelinePoint]
    monthly_timeline: List[TimelinePoint]
    snapshots: List[SnapshotPoint]
    period_comparison: PeriodComparison
    insights: AiInsights
    availability: DataAvailability


class CompareChannelsResponse(BaseModel):
    channel_a: ChannelAnalyticsResponse
    channel_b: ChannelAnalyticsResponse
    comparison_summary: List[str]


class PrivateAnalyticsPoint(BaseModel):
    date: str
    views: int
    estimated_minutes_watched: int
    average_view_duration: float
    subscribers_gained: int
    subscribers_lost: int


class PrivateAnalyticsResponse(BaseModel):
    connected: bool
    channel_id: Optional[str] = None
    channel_title: Optional[str] = None
    date_range_days: int = 28
    total_watch_time_hours: Optional[float] = None
    avg_view_duration_seconds: Optional[float] = None
    net_subscribers_gained: Optional[int] = None
    daily_metrics: List[PrivateAnalyticsPoint] = Field(default_factory=list)
    message: Optional[str] = None
