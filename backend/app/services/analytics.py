from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from app.models import ChannelSnapshot
from app.schemas import (
    AiInsights,
    ChannelAnalyticsResponse,
    ChannelInfo,
    ContentMix,
    DataAvailability,
    KpiMetrics,
    PeriodComparison,
    PublishingFrequency,
    SnapshotPoint,
    TimelinePoint,
    VideoItem,
)
from app.services.youtube_api import format_duration, parse_iso8601_duration


def _safe_int(value: Any, default: int = 0) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def _parse_dt(iso_str: Optional[str]) -> datetime:
    if not iso_str:
        return datetime.now(timezone.utc)
    return datetime.fromisoformat(iso_str.replace("Z", "+00:00"))


def _classify_short(duration_seconds: int, title: str, description: str) -> bool:
    """
    Classify video as a YouTube Short:
    - Duration <= 60 seconds, OR
    - Duration <= 180 seconds AND explicitly tagged with #short / #shorts.
    """
    if duration_seconds <= 0:
        return False
    if duration_seconds <= 60:
        return True
    text = f"{title} {description}".lower()
    if duration_seconds <= 180 and ("#shorts" in text or "#short" in text):
        return True
    return False


def _record_snapshot(db: Session, channel_info: ChannelInfo, total_subs: int, total_views: int, total_videos: int) -> List[ChannelSnapshot]:
    """
    Store a channel snapshot if no snapshot exists in the last 6 hours,
    and return all recorded snapshots for this channel ordered chronologically.
    """
    now = datetime.now(timezone.utc)
    latest = (
        db.query(ChannelSnapshot)
        .filter(ChannelSnapshot.channel_id == channel_info.channel_id)
        .order_by(ChannelSnapshot.recorded_at.desc())
        .first()
    )
    should_insert = True
    if latest:
        rec_at = latest.recorded_at
        if rec_at.tzinfo is None:
            rec_at = rec_at.replace(tzinfo=timezone.utc)
        if (now - rec_at) < timedelta(hours=6):
            should_insert = False

    if should_insert:
        db.add(
            ChannelSnapshot(
                channel_id=channel_info.channel_id,
                title=channel_info.title,
                subscriber_count=total_subs,
                view_count=total_views,
                video_count=total_videos,
                recorded_at=now,
            )
        )
        db.commit()

    return (
        db.query(ChannelSnapshot)
        .filter(ChannelSnapshot.channel_id == channel_info.channel_id)
        .order_by(ChannelSnapshot.recorded_at.asc())
        .all()
    )


def _aggregate_timeline(df: pd.DataFrame, freq: str) -> List[TimelinePoint]:
    if df.empty:
        return []
    work = df.copy()
    work["published_at"] = pd.to_datetime(work["published_at"], utc=True)
    work = work.set_index("published_at").sort_index()

    grouped = work.resample(freq).agg(
        views=("view_count", "sum"),
        likes=("like_count", "sum"),
        comments=("comment_count", "sum"),
        videos_published=("video_id", "count"),
        avg_engagement_rate=("engagement_rate", "mean"),
    )
    grouped = grouped[grouped["videos_published"] > 0]

    points: List[TimelinePoint] = []
    for idx, row in grouped.iterrows():
        if freq == "ME":
            label = idx.strftime("%b %Y")
        elif freq == "W":
            label = idx.strftime("%d %b")
        else:
            label = idx.strftime("%d %b")
        points.append(
            TimelinePoint(
                period=label,
                views=int(row["views"]),
                likes=int(row["likes"]),
                comments=int(row["comments"]),
                videos_published=int(row["videos_published"]),
                avg_engagement_rate=round(float(row["avg_engagement_rate"] or 0.0), 2),
            )
        )
    return points


def _build_insights(
    channel: ChannelInfo,
    kpis: KpiMetrics,
    mix: ContentMix,
    freq: PublishingFrequency,
    videos: List[VideoItem],
) -> AiInsights:
    outliers = [v for v in videos if v.is_outlier]
    strengths: List[str] = []
    suggestions: List[str] = []
    outlier_highlights: List[str] = []

    if kpis.engagement_rate >= 4.0:
        strengths.append(
            f"Strong audience engagement at {kpis.engagement_rate:.2f}% across recent uploads (above typical 2–3% creator benchmarks)."
        )
    elif kpis.engagement_rate >= 2.0:
        strengths.append(
            f"Healthy engagement rate of {kpis.engagement_rate:.2f}% across {kpis.analyzed_video_count} analyzed videos."
        )
    else:
        suggestions.append(
            f"Engagement rate is {kpis.engagement_rate:.2f}%. Consider adding stronger end-of-video discussion prompts or pinned questions to boost comments and likes."
        )

    if mix.shorts_count > 0 and mix.long_form_count > 0:
        if mix.shorts_avg_views > mix.long_form_avg_views * 1.25:
            strengths.append(
                f"Shorts average {int(mix.shorts_avg_views):,} views vs {int(mix.long_form_avg_views):,} for long-form, making Shorts your strongest top-of-funnel discovery driver."
            )
            suggestions.append(
                "Use high-performing Shorts to funnel viewers into related long-form videos via the Related Video link."
            )
        elif mix.long_form_avg_views > mix.shorts_avg_views:
            strengths.append(
                f"Long-form videos lead with {int(mix.long_form_avg_views):,} avg views vs {int(mix.shorts_avg_views):,} for Shorts."
            )
            suggestions.append(
                "Repurpose standout 30–45s moments from your top long-form videos into Shorts to capture incremental discovery."
            )
    elif mix.shorts_count == 0 and mix.long_form_count > 0:
        suggestions.append(
            "No Shorts detected in recent uploads. Testing 1–2 vertical Shorts per week can expand reach to non-subscribers."
        )

    if freq.videos_per_week > 0:
        if freq.videos_per_week >= 2.0:
            strengths.append(
                f"Consistent publishing cadence of {freq.videos_per_week:.1f} videos/week (every ~{freq.avg_days_between_uploads or 0:.1f} days)."
            )
        else:
            suggestions.append(
                f"Current cadence is {freq.videos_per_week:.1f} videos/week. Increasing consistency or batching Shorts between long-form uploads can stabilize momentum."
            )

    if outliers:
        top_outlier = outliers[0]
        outlier_highlights = [
            f"'{v.title}' reached {v.view_count:,} views ({v.outlier_score:.1f}x channel median)."
            for v in outliers[:3]
        ]
        suggestions.append(
            f"Analyze packaging (title + thumbnail angle) of '{top_outlier.title}' ({top_outlier.outlier_score:.1f}x median views) and produce follow-up topics in that format."
        )
    else:
        suggestions.append(
            "Recent video views are tightly clustered around the median. Experiment with sharper title hooks or new topic angles to spark breakout outliers."
        )

    if not strengths:
        strengths.append(
            f"Analyzed {kpis.analyzed_video_count} recent videos averaging {int(kpis.avg_views_per_video):,} views per upload."
        )

    summary = (
        f"{channel.title} has {kpis.total_subscribers:,} subscribers and {kpis.total_views:,} total channel views "
        f"across {kpis.total_videos:,} videos. Over the {kpis.analyzed_video_count} most recent uploads, "
        f"videos average {int(kpis.avg_views_per_video):,} views (median {int(kpis.median_views_per_video):,}) "
        f"with a {kpis.engagement_rate:.2f}% engagement rate."
    )

    return AiInsights(
        summary=summary,
        strengths=strengths,
        suggestions=suggestions,
        outlier_highlights=outlier_highlights,
        generated_at=datetime.now(timezone.utc),
    )


def build_channel_analytics(
    channel_raw: Dict[str, Any],
    videos_raw: List[Dict[str, Any]],
    db: Optional[Session],
    is_demo: bool = False,
    cached: bool = False,
    cache_timestamp: Optional[datetime] = None,
    private_connected: bool = False,
    demo_snapshots: Optional[List[SnapshotPoint]] = None,
) -> ChannelAnalyticsResponse:
    snippet = channel_raw.get("snippet", {})
    stats = channel_raw.get("statistics", {})
    branding = channel_raw.get("brandingSettings", {}).get("image", {})
    thumbs = snippet.get("thumbnails", {})
    thumb_url = (
        thumbs.get("high", {}).get("url")
        or thumbs.get("medium", {}).get("url")
        or thumbs.get("default", {}).get("url")
        or ""
    )

    channel_info = ChannelInfo(
        channel_id=channel_raw["id"],
        title=snippet.get("title", "Unknown Channel"),
        handle=snippet.get("customUrl"),
        description=snippet.get("description", ""),
        custom_url=snippet.get("customUrl"),
        country=snippet.get("country"),
        published_at=_parse_dt(snippet.get("publishedAt")) if snippet.get("publishedAt") else None,
        thumbnail_url=thumb_url,
        banner_url=branding.get("bannerExternalUrl"),
        hidden_subscriber_count=bool(stats.get("hiddenSubscriberCount", False)),
    )

    total_subs = _safe_int(stats.get("subscriberCount"))
    total_views = _safe_int(stats.get("viewCount"))
    total_videos = _safe_int(stats.get("videoCount"))

    # Parse videos
    parsed_rows: List[Dict[str, Any]] = []
    for v in videos_raw:
        v_snip = v.get("snippet", {})
        v_stats = v.get("statistics", {})
        v_content = v.get("contentDetails", {})
        v_thumbs = v_snip.get("thumbnails", {})
        v_thumb = (
            v_thumbs.get("high", {}).get("url")
            or v_thumbs.get("medium", {}).get("url")
            or v_thumbs.get("default", {}).get("url")
            or ""
        )

        duration_sec = parse_iso8601_duration(v_content.get("duration", ""))
        views = _safe_int(v_stats.get("viewCount"))
        likes = _safe_int(v_stats.get("likeCount"))
        comments = _safe_int(v_stats.get("commentCount"))
        eng_rate = ((likes + comments) / views * 100.0) if views > 0 else 0.0
        title = v_snip.get("title", "Untitled Video")
        desc = v_snip.get("description", "")
        is_short = _classify_short(duration_sec, title, desc)

        parsed_rows.append(
            {
                "video_id": v["id"],
                "title": title,
                "description": desc,
                "thumbnail_url": v_thumb,
                "published_at": _parse_dt(v_snip.get("publishedAt")),
                "duration_seconds": duration_sec,
                "duration_formatted": format_duration(duration_sec),
                "is_short": is_short,
                "view_count": views,
                "like_count": likes,
                "comment_count": comments,
                "engagement_rate": round(eng_rate, 2),
                "url": f"https://www.youtube.com/watch?v={v['id']}",
            }
        )

    df = pd.DataFrame(parsed_rows)
    if not df.empty:
        median_views = float(np.median(df["view_count"].to_numpy(dtype=float)))
        mean_views = float(np.mean(df["view_count"].to_numpy(dtype=float)))
        sum_views = int(df["view_count"].sum())
        sum_likes = int(df["like_count"].sum())
        sum_comments = int(df["comment_count"].sum())
        overall_eng = ((sum_likes + sum_comments) / sum_views * 100.0) if sum_views > 0 else 0.0

        # Outlier detection: ratio to median + z-score
        views_arr = df["view_count"].to_numpy(dtype=float)
        std_views = float(np.std(views_arr)) if len(views_arr) > 1 else 0.0
        denom = median_views if median_views > 0 else 1.0
        df["outlier_score"] = np.round(views_arr / denom, 2)
        if std_views > 0:
            z_scores = (views_arr - mean_views) / std_views
            df["is_outlier"] = (df["outlier_score"] >= 2.0) | (z_scores >= 1.5)
        else:
            df["is_outlier"] = False

        df = df.sort_values("view_count", ascending=False).reset_index(drop=True)
        df["performance_rank"] = np.arange(1, len(df) + 1)
    else:
        median_views = 0.0
        mean_views = 0.0
        overall_eng = 0.0

    # Snapshots
    snapshot_points: List[SnapshotPoint] = []
    sub_delta: Optional[int] = None
    views_delta: Optional[int] = None
    comparison_note: Optional[str] = None

    if demo_snapshots is not None:
        snapshot_points = demo_snapshots
    elif db is not None:
        snaps = _record_snapshot(db, channel_info, total_subs, total_views, total_videos)
        snapshot_points = [
            SnapshotPoint(
                recorded_at=s.recorded_at.strftime("%Y-%m-%d %H:%M"),
                subscriber_count=int(s.subscriber_count),
                view_count=int(s.view_count),
                video_count=int(s.video_count),
            )
            for s in snaps
        ]

    if len(snapshot_points) >= 2:
        first_s = snapshot_points[0]
        last_s = snapshot_points[-1]
        sub_delta = last_s.subscriber_count - first_s.subscriber_count
        views_delta = last_s.view_count - first_s.view_count
        comparison_note = f"Change since {first_s.recorded_at}"
    else:
        comparison_note = "First snapshot recorded; check back later for historical delta"

    kpis = KpiMetrics(
        total_subscribers=total_subs,
        total_views=total_views,
        total_videos=total_videos,
        analyzed_video_count=len(df),
        avg_views_per_video=round(mean_views, 1),
        median_views_per_video=round(median_views, 1),
        engagement_rate=round(overall_eng, 2),
        subscriber_delta=sub_delta,
        views_delta=views_delta,
        comparison_note=comparison_note,
    )

    # Content mix
    if not df.empty:
        shorts_df = df[df["is_short"]]
        long_df = df[~df["is_short"]]
        s_cnt = int(len(shorts_df))
        l_cnt = int(len(long_df))
        total_cnt = s_cnt + l_cnt
        s_views = int(shorts_df["view_count"].sum()) if s_cnt else 0
        l_views = int(long_df["view_count"].sum()) if l_cnt else 0
        s_avg = float(shorts_df["view_count"].mean()) if s_cnt else 0.0
        l_avg = float(long_df["view_count"].mean()) if l_cnt else 0.0
        s_eng = (
            float((shorts_df["like_count"].sum() + shorts_df["comment_count"].sum()) / s_views * 100.0)
            if s_views > 0
            else 0.0
        )
        l_eng = (
            float((long_df["like_count"].sum() + long_df["comment_count"].sum()) / l_views * 100.0)
            if l_views > 0
            else 0.0
        )
        mix = ContentMix(
            shorts_count=s_cnt,
            long_form_count=l_cnt,
            shorts_views=s_views,
            long_form_views=l_views,
            shorts_avg_views=round(s_avg, 1),
            long_form_avg_views=round(l_avg, 1),
            shorts_engagement_rate=round(s_eng, 2),
            long_form_engagement_rate=round(l_eng, 2),
            shorts_share_pct=round((s_cnt / total_cnt * 100.0) if total_cnt else 0.0, 1),
            long_form_share_pct=round((l_cnt / total_cnt * 100.0) if total_cnt else 0.0, 1),
        )
    else:
        mix = ContentMix(
            shorts_count=0,
            long_form_count=0,
            shorts_views=0,
            long_form_views=0,
            shorts_avg_views=0.0,
            long_form_avg_views=0.0,
            shorts_engagement_rate=0.0,
            long_form_engagement_rate=0.0,
            shorts_share_pct=0.0,
            long_form_share_pct=0.0,
        )

    # Publishing frequency
    if not df.empty and len(df) >= 2:
        dates = pd.to_datetime(df["published_at"], utc=True).sort_values()
        span_days = max((dates.iloc[-1] - dates.iloc[0]).total_seconds() / 86400.0, 1.0)
        videos_per_week = round(len(df) / (span_days / 7.0), 2)
        diffs = dates.diff().dropna().dt.total_seconds() / 86400.0
        avg_gap = round(float(diffs.mean()), 1) if not diffs.empty else None
        most_active_day = str(dates.dt.day_name().mode().iloc[0])
        last_upload = dates.iloc[-1].to_pydatetime()
    elif not df.empty:
        videos_per_week = 0.0
        avg_gap = None
        most_active_day = pd.to_datetime(df["published_at"].iloc[0], utc=True).day_name()
        last_upload = pd.to_datetime(df["published_at"].iloc[0], utc=True).to_pydatetime()
    else:
        videos_per_week = 0.0
        avg_gap = None
        most_active_day = None
        last_upload = None

    pub_freq = PublishingFrequency(
        videos_per_week=videos_per_week,
        avg_days_between_uploads=avg_gap,
        most_active_day=most_active_day,
        last_upload_at=last_upload,
    )

    # Timelines
    daily_tl = _aggregate_timeline(df, "D")
    weekly_tl = _aggregate_timeline(df, "W")
    monthly_tl = _aggregate_timeline(df, "ME")

    # Period comparison (Last 30d vs Prior 30d of published videos)
    now = datetime.now(timezone.utc)
    if not df.empty:
        df_dates = pd.to_datetime(df["published_at"], utc=True)
        cutoff_30 = now - timedelta(days=30)
        cutoff_60 = now - timedelta(days=60)
        curr_df = df[df_dates >= cutoff_30]
        prev_df = df[(df_dates >= cutoff_60) & (df_dates < cutoff_30)]

        curr_views = int(curr_df["view_count"].sum()) if not curr_df.empty else 0
        prev_views = int(prev_df["view_count"].sum()) if not prev_df.empty else 0
        pct_change = (
            round(((curr_views - prev_views) / prev_views) * 100.0, 1)
            if prev_views > 0
            else None
        )
        period_comp = PeriodComparison(
            current_label="Last 30 Days",
            previous_label="Prior 30 Days",
            current_views=curr_views,
            previous_views=prev_views,
            views_change_pct=pct_change,
            current_videos=int(len(curr_df)),
            previous_videos=int(len(prev_df)),
            current_avg_engagement=round(float(curr_df["engagement_rate"].mean()), 2) if not curr_df.empty else 0.0,
            previous_avg_engagement=round(float(prev_df["engagement_rate"].mean()), 2) if not prev_df.empty else 0.0,
            note="Based on cumulative views & engagement of videos published in each 30-day window.",
        )
    else:
        period_comp = PeriodComparison(
            current_label="Last 30 Days",
            previous_label="Prior 30 Days",
            current_views=0,
            previous_views=0,
            views_change_pct=None,
            current_videos=0,
            previous_videos=0,
            current_avg_engagement=0.0,
            previous_avg_engagement=0.0,
            note="No recent videos available for period comparison.",
        )

    videos_list = [VideoItem(**row) for row in df.to_dict(orient="records")] if not df.empty else []
    insights = _build_insights(channel_info, kpis, mix, pub_freq, videos_list)

    limitations = [
        "Public YouTube Data API v3 provides current cumulative totals, not historical daily subscriber counts.",
        "Watch time, average view duration, audience retention, and demographics require channel-owner Google OAuth authorization.",
    ]
    if len(snapshot_points) < 2 and not is_demo:
        limitations.append(
            "Historical subscriber trend chart will populate as snapshots are recorded over time."
        )

    availability = DataAvailability(
        is_demo=is_demo,
        data_source="demo" if is_demo else "youtube_api_v3",
        cached=cached,
        cache_timestamp=cache_timestamp,
        historical_snapshots_count=len(snapshot_points),
        has_historical_subscribers=len(snapshot_points) >= 2,
        private_analytics_connected=private_connected,
        limitations=limitations,
    )

    return ChannelAnalyticsResponse(
        channel=channel_info,
        kpis=kpis,
        content_mix=mix,
        publishing_frequency=pub_freq,
        videos=videos_list,
        daily_timeline=daily_tl,
        weekly_timeline=weekly_tl,
        monthly_timeline=monthly_tl,
        snapshots=snapshot_points,
        period_comparison=period_comp,
        insights=insights,
        availability=availability,
    )
