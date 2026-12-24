from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
import statistics
from typing import Any, Dict, List, Optional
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
    dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt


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


def _record_snapshot(
    db: Session,
    channel_info: ChannelInfo,
    total_subs: int,
    total_views: int,
    total_videos: int,
) -> List[ChannelSnapshot]:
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


def _aggregate_timeline(rows: List[Dict[str, Any]], freq: str) -> List[TimelinePoint]:
    if not rows:
        return []

    buckets: Dict[tuple, List[Dict[str, Any]]] = defaultdict(list)
    for r in rows:
        dt: datetime = r["published_at"]
        if freq == "ME":
            key = (dt.year, dt.month)
        elif freq == "W":
            # Start of ISO week (Monday)
            week_start = (dt - timedelta(days=dt.weekday())).date()
            key = (week_start.year, week_start.month, week_start.day)
        else:
            d = dt.date()
            key = (d.year, d.month, d.day)
        buckets[key].append(r)

    points: List[TimelinePoint] = []
    for key in sorted(buckets.keys()):
        items = buckets[key]
        if freq == "ME":
            label = datetime(key[0], key[1], 1).strftime("%b %Y")
        else:
            label = datetime(key[0], key[1], key[2]).strftime("%d %b")

        avg_eng = statistics.mean(i["engagement_rate"] for i in items)
        points.append(
            TimelinePoint(
                period=label,
                views=sum(i["view_count"] for i in items),
                likes=sum(i["like_count"] for i in items),
                comments=sum(i["comment_count"] for i in items),
                videos_published=len(items),
                avg_engagement_rate=round(float(avg_eng), 2),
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

    if parsed_rows:
        view_vals = [float(r["view_count"]) for r in parsed_rows]
        median_views = float(statistics.median(view_vals))
        mean_views = float(statistics.mean(view_vals))
        sum_views = sum(r["view_count"] for r in parsed_rows)
        sum_likes = sum(r["like_count"] for r in parsed_rows)
        sum_comments = sum(r["comment_count"] for r in parsed_rows)
        overall_eng = ((sum_likes + sum_comments) / sum_views * 100.0) if sum_views > 0 else 0.0

        std_views = float(statistics.pstdev(view_vals)) if len(view_vals) > 1 else 0.0
        denom = median_views if median_views > 0 else 1.0
        for r in parsed_rows:
            score = round(r["view_count"] / denom, 2)
            r["outlier_score"] = score
            if std_views > 0:
                z_score = (r["view_count"] - mean_views) / std_views
                r["is_outlier"] = (score >= 2.0) or (z_score >= 1.5)
            else:
                r["is_outlier"] = False

        parsed_rows.sort(key=lambda x: x["view_count"], reverse=True)
        for idx, r in enumerate(parsed_rows, start=1):
            r["performance_rank"] = idx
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
        analyzed_video_count=len(parsed_rows),
        avg_views_per_video=round(mean_views, 1),
        median_views_per_video=round(median_views, 1),
        engagement_rate=round(overall_eng, 2),
        subscriber_delta=sub_delta,
        views_delta=views_delta,
        comparison_note=comparison_note,
    )

    # Content mix
    if parsed_rows:
        shorts_rows = [r for r in parsed_rows if r["is_short"]]
        long_rows = [r for r in parsed_rows if not r["is_short"]]
        s_cnt = len(shorts_rows)
        l_cnt = len(long_rows)
        total_cnt = s_cnt + l_cnt
        s_views = sum(r["view_count"] for r in shorts_rows)
        l_views = sum(r["view_count"] for r in long_rows)
        s_avg = (s_views / s_cnt) if s_cnt else 0.0
        l_avg = (l_views / l_cnt) if l_cnt else 0.0
        s_eng = (
            (sum(r["like_count"] + r["comment_count"] for r in shorts_rows) / s_views * 100.0)
            if s_views > 0
            else 0.0
        )
        l_eng = (
            (sum(r["like_count"] + r["comment_count"] for r in long_rows) / l_views * 100.0)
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
    if len(parsed_rows) >= 2:
        dates = sorted(r["published_at"] for r in parsed_rows)
        span_days = max((dates[-1] - dates[0]).total_seconds() / 86400.0, 1.0)
        videos_per_week = round(len(parsed_rows) / (span_days / 7.0), 2)
        gaps = [(dates[i] - dates[i - 1]).total_seconds() / 86400.0 for i in range(1, len(dates))]
        avg_gap = round(statistics.mean(gaps), 1) if gaps else None
        most_active_day = Counter(d.strftime("%A") for d in dates).most_common(1)[0][0]
        last_upload = dates[-1]
    elif len(parsed_rows) == 1:
        videos_per_week = 0.0
        avg_gap = None
        last_upload = parsed_rows[0]["published_at"]
        most_active_day = last_upload.strftime("%A")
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

    daily_tl = _aggregate_timeline(parsed_rows, "D")
    weekly_tl = _aggregate_timeline(parsed_rows, "W")
    monthly_tl = _aggregate_timeline(parsed_rows, "ME")

    # Period comparison (Last 30d vs Prior 30d of published videos)
    now = datetime.now(timezone.utc)
    if parsed_rows:
        cutoff_30 = now - timedelta(days=30)
        cutoff_60 = now - timedelta(days=60)
        curr_rows = [r for r in parsed_rows if r["published_at"] >= cutoff_30]
        prev_rows = [r for r in parsed_rows if cutoff_60 <= r["published_at"] < cutoff_30]

        curr_views = sum(r["view_count"] for r in curr_rows)
        prev_views = sum(r["view_count"] for r in prev_rows)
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
            current_videos=len(curr_rows),
            previous_videos=len(prev_rows),
            current_avg_engagement=round(statistics.mean(r["engagement_rate"] for r in curr_rows), 2)
            if curr_rows
            else 0.0,
            previous_avg_engagement=round(statistics.mean(r["engagement_rate"] for r in prev_rows), 2)
            if prev_rows
            else 0.0,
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

    videos_list = [VideoItem(**row) for row in parsed_rows]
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
