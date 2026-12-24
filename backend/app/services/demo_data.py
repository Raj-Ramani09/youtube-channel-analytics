from datetime import datetime, timedelta, timezone
from typing import Dict, List, Tuple

from app.schemas import ChannelAnalyticsResponse, SnapshotPoint
from app.services.analytics import build_channel_analytics


def _build_sample_channel_a() -> Tuple[Dict, List[Dict], List[SnapshotPoint]]:
    now = datetime.now(timezone.utc)
    channel = {
        "id": "UC_DEMO_TECHCRAFT_01",
        "snippet": {
            "title": "TechCraft Studio (Demo)",
            "customUrl": "@techcraftstudio",
            "description": "Sample demo channel showcasing hardware reviews, coding workflows, and creator tech deep-dives. Clearly marked as Demo Mode.",
            "country": "US",
            "publishedAt": "2020-03-14T10:00:00Z",
            "thumbnails": {
                "high": {"url": "https://images.unsplash.com/photo-1518770660439-4636190af475?w=240&h=240&fit=crop"}
            },
        },
        "statistics": {
            "subscriberCount": "482500",
            "viewCount": "64820400",
            "videoCount": "312",
            "hiddenSubscriberCount": False,
        },
    }

    specs = [
        ("Why Everyone Is Switching to Local AI Agents in 2026", 412000, 21400, 1840, "PT14M22S", 4),
        ("M4 Max vs Custom Linux Workstation — Real Benchmarks", 295000, 14200, 1290, "PT18M05S", 9),
        ("3 Terminal Tricks That Save Me 2 Hours Daily #shorts", 580000, 34500, 920, "PT44S", 12),
        ("Building a Home Server Rack Under $600", 174000, 8900, 640, "PT16M40S", 18),
        ("The Honest Truth About Mechanical Keyboards #shorts", 198000, 11200, 410, "PT52S", 22),
        ("Desk Setup Tour 2026: Minimalist & Cable-Free", 243000, 13400, 880, "PT11M18S", 27),
        ("Docker Compose Mistakes Every Developer Makes", 132000, 6800, 510, "PT13M10S", 34),
        ("FastAPI vs Node.js: Latency Test #shorts", 264000, 15900, 740, "PT39S", 39),
        ("I Automated My Entire Morning Workflow with Python", 338000, 18600, 1120, "PT15M50S", 45),
        ("OLED Ultrawide After 6 Months — Burn-In Check", 159000, 7400, 590, "PT10M35S", 52),
        ("Stop Using Print Statements for Debugging #shorts", 145000, 8300, 330, "PT48S", 58),
        ("Complete Git & GitHub Masterclass for Teams", 218000, 11900, 670, "PT24M12S", 66),
        ("My Minimalist Neovim Config Explained", 112000, 5900, 420, "PT12M08S", 74),
        ("Why Your Wi-Fi Is Slow (And How to Fix It) #shorts", 391000, 22800, 810, "PT55S", 81),
    ]

    thumbs = [
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=480&h=270&fit=crop",
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=480&h=270&fit=crop",
        "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=480&h=270&fit=crop",
        "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=480&h=270&fit=crop",
    ]

    videos = []
    for i, (title, views, likes, comments, dur, days_ago) in enumerate(specs):
        videos.append(
            {
                "id": f"demo_vid_a_{i+1}",
                "snippet": {
                    "title": title,
                    "description": "Sample demo video entry for YouTube Analytics Pro.",
                    "publishedAt": (now - timedelta(days=days_ago)).isoformat(),
                    "thumbnails": {"high": {"url": thumbs[i % len(thumbs)]}},
                },
                "statistics": {
                    "viewCount": str(views),
                    "likeCount": str(likes),
                    "commentCount": str(comments),
                },
                "contentDetails": {"duration": dur},
            }
        )

    snapshots = [
        SnapshotPoint(recorded_at=(now - timedelta(days=30)).strftime("%Y-%m-%d %H:%M"), subscriber_count=461200, view_count=61100000, video_count=306),
        SnapshotPoint(recorded_at=(now - timedelta(days=20)).strftime("%Y-%m-%d %H:%M"), subscriber_count=468400, view_count=62340000, video_count=308),
        SnapshotPoint(recorded_at=(now - timedelta(days=10)).strftime("%Y-%m-%d %H:%M"), subscriber_count=475900, view_count=63580000, video_count=310),
        SnapshotPoint(recorded_at=now.strftime("%Y-%m-%d %H:%M"), subscriber_count=482500, view_count=64820400, video_count=312),
    ]
    return channel, videos, snapshots


def _build_sample_channel_b() -> Tuple[Dict, List[Dict], List[SnapshotPoint]]:
    now = datetime.now(timezone.utc)
    channel = {
        "id": "UC_DEMO_DEVPULSE_02",
        "snippet": {
            "title": "DevPulse Daily (Demo)",
            "customUrl": "@devpulsedaily",
            "description": "Second demo channel for side-by-side channel comparison in Demo Mode.",
            "country": "CA",
            "publishedAt": "2021-07-01T12:00:00Z",
            "thumbnails": {
                "high": {"url": "https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=240&h=240&fit=crop"}
            },
        },
        "statistics": {
            "subscriberCount": "295400",
            "viewCount": "38940000",
            "videoCount": "418",
            "hiddenSubscriberCount": False,
        },
    }

    specs = [
        ("React 19 Patterns You Should Actually Use", 184000, 9200, 610, "PT11M45S", 3),
        ("CSS Grid in 45 Seconds #shorts", 312000, 19400, 480, "PT45S", 7),
        ("Postgres Indexing Visualized", 142000, 7900, 520, "PT13M20S", 14),
        ("Tailwind v4 Migration Guide", 96000, 4600, 310, "PT9M50S", 21),
        ("Why TypeScript Enums Are Tricky #shorts", 224000, 12100, 430, "PT41S", 28),
        ("Building Real-Time Dashboards with FastAPI", 128000, 6700, 390, "PT17M10S", 36),
        ("5 VS Code Extensions I Removed #shorts", 189000, 9800, 290, "PT50S", 44),
        ("System Design: Rate Limiting Explained", 215000, 11400, 720, "PT15M05S", 53),
    ]

    thumbs = [
        "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=480&h=270&fit=crop",
        "https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=480&h=270&fit=crop",
    ]

    videos = []
    for i, (title, views, likes, comments, dur, days_ago) in enumerate(specs):
        videos.append(
            {
                "id": f"demo_vid_b_{i+1}",
                "snippet": {
                    "title": title,
                    "description": "Sample demo video entry for DevPulse Daily.",
                    "publishedAt": (now - timedelta(days=days_ago)).isoformat(),
                    "thumbnails": {"high": {"url": thumbs[i % len(thumbs)]}},
                },
                "statistics": {
                    "viewCount": str(views),
                    "likeCount": str(likes),
                    "commentCount": str(comments),
                },
                "contentDetails": {"duration": dur},
            }
        )

    snapshots = [
        SnapshotPoint(recorded_at=(now - timedelta(days=30)).strftime("%Y-%m-%d %H:%M"), subscriber_count=284000, view_count=36800000, video_count=412),
        SnapshotPoint(recorded_at=(now - timedelta(days=15)).strftime("%Y-%m-%d %H:%M"), subscriber_count=289600, view_count=37850000, video_count=415),
        SnapshotPoint(recorded_at=now.strftime("%Y-%m-%d %H:%M"), subscriber_count=295400, view_count=38940000, video_count=418),
    ]
    return channel, videos, snapshots


def get_demo_analytics(channel_key: str = "techcraft") -> ChannelAnalyticsResponse:
    key = channel_key.strip().lower()
    if "devpulse" in key or key == "b" or key == "UC_DEMO_DEVPULSE_02".lower():
        ch, vids, snaps = _build_sample_channel_b()
    else:
        ch, vids, snaps = _build_sample_channel_a()

    return build_channel_analytics(
        channel_raw=ch,
        videos_raw=vids,
        db=None,
        is_demo=True,
        cached=False,
        cache_timestamp=datetime.now(timezone.utc),
        private_connected=False,
        demo_snapshots=snaps,
    )
