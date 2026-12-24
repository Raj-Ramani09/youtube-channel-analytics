import csv
import io
from datetime import datetime, timezone
from fpdf import FPDF, XPos, YPos

from app.schemas import ChannelAnalyticsResponse


def _sanitize_latin1(text: str) -> str:
    """Replace non-latin1 characters so standard PDF fonts render cleanly without crashing."""
    return text.encode("latin-1", errors="replace").decode("latin-1")


def generate_csv_report(data: ChannelAnalyticsResponse) -> bytes:
    fieldnames = [
        "Rank",
        "Video ID",
        "Title",
        "Format",
        "Duration",
        "Published At",
        "Views",
        "Likes",
        "Comments",
        "Engagement Rate (%)",
        "Outlier Score (x Median)",
        "Outlier",
        "URL",
    ]
    buffer = io.StringIO()
    buffer.write("# YouTube Analytics Pro - Video Performance Report\n")
    buffer.write(f"# Channel: {data.channel.title} ({data.channel.channel_id})\n")
    buffer.write(f"# Data Source: {'DEMO MODE' if data.availability.is_demo else 'YouTube Data API v3'}\n")
    buffer.write(f"# Generated At: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}\n")

    writer = csv.DictWriter(buffer, fieldnames=fieldnames)
    writer.writeheader()
    for v in data.videos:
        writer.writerow(
            {
                "Rank": v.performance_rank,
                "Video ID": v.video_id,
                "Title": v.title,
                "Format": "Short" if v.is_short else "Long-form",
                "Duration": v.duration_formatted,
                "Published At": v.published_at.strftime("%Y-%m-%d %H:%M UTC"),
                "Views": v.view_count,
                "Likes": v.like_count,
                "Comments": v.comment_count,
                "Engagement Rate (%)": v.engagement_rate,
                "Outlier Score (x Median)": v.outlier_score,
                "Outlier": "Yes" if v.is_outlier else "No",
                "URL": v.url,
            }
        )
    return buffer.getvalue().encode("utf-8-sig")


def generate_pdf_report(data: ChannelAnalyticsResponse) -> bytes:
    pdf = FPDF()
    pdf.set_margins(14, 14, 14)
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    # Header bar
    pdf.set_fill_color(15, 23, 42)
    pdf.rect(0, 0, 210, 32, style="F")
    pdf.set_text_color(255, 255, 255)
    pdf.set_font("Helvetica", "B", 18)
    pdf.set_xy(14, 9)
    pdf.cell(0, 8, "YouTube Analytics Pro - Channel Report", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 10)
    pdf.set_x(14)
    source_label = "DEMO MODE (Sample Data)" if data.availability.is_demo else "Live YouTube Data API v3"
    generated_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    pdf.cell(
        0,
        6,
        _sanitize_latin1(f"{data.channel.title}  |  {source_label}  |  Generated: {generated_str}"),
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )

    pdf.set_y(38)
    pdf.set_x(14)
    pdf.set_text_color(15, 23, 42)

    # KPI Section
    pdf.set_font("Helvetica", "B", 13)
    pdf.cell(0, 8, "Channel Performance Overview", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 10)
    kpis = [
        ("Total Subscribers", f"{data.kpis.total_subscribers:,}"),
        ("Total Channel Views", f"{data.kpis.total_views:,}"),
        ("Total Videos", f"{data.kpis.total_videos:,}"),
        ("Avg Views / Video", f"{int(data.kpis.avg_views_per_video):,}"),
        ("Estimated Engagement Rate", f"{data.kpis.engagement_rate:.2f}%"),
        ("Publishing Cadence", f"{data.publishing_frequency.videos_per_week:.1f} videos / week"),
    ]
    for label, val in kpis:
        pdf.cell(75, 7, label, border=1)
        pdf.cell(107, 7, val, border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    pdf.ln(6)
    pdf.set_font("Helvetica", "B", 13)
    pdf.cell(0, 8, "Shorts vs Long-Form Breakdown", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 10)
    mix = data.content_mix
    pdf.cell(62, 7, f"Shorts: {mix.shorts_count} ({mix.shorts_share_pct}%)", border=1)
    pdf.cell(60, 7, f"Avg Views: {int(mix.shorts_avg_views):,}", border=1)
    pdf.cell(60, 7, f"Eng Rate: {mix.shorts_engagement_rate:.2f}%", border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.cell(62, 7, f"Long-Form: {mix.long_form_count} ({mix.long_form_share_pct}%)", border=1)
    pdf.cell(60, 7, f"Avg Views: {int(mix.long_form_avg_views):,}", border=1)
    pdf.cell(60, 7, f"Eng Rate: {mix.long_form_engagement_rate:.2f}%", border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    pdf.ln(6)
    pdf.set_font("Helvetica", "B", 13)
    pdf.cell(0, 8, "AI Performance Summary & Suggestions", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 10)
    pdf.set_x(14)
    pdf.multi_cell(182, 5.5, _sanitize_latin1(data.insights.summary))
    pdf.ln(2)
    for sug in data.insights.suggestions[:4]:
        pdf.set_x(14)
        pdf.multi_cell(182, 5.5, _sanitize_latin1(f"- {sug}"))

    pdf.ln(6)
    pdf.set_font("Helvetica", "B", 13)
    pdf.cell(0, 8, "Top 12 Videos by Views", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "B", 9)
    pdf.cell(12, 7, "#", border=1)
    pdf.cell(98, 7, "Video Title", border=1)
    pdf.cell(22, 7, "Format", border=1)
    pdf.cell(28, 7, "Views", border=1)
    pdf.cell(22, 7, "Eng %", border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    pdf.set_font("Helvetica", "", 8.5)
    for v in data.videos[:12]:
        title_short = (v.title[:48] + "...") if len(v.title) > 51 else v.title
        pdf.cell(12, 6.5, str(v.performance_rank), border=1)
        pdf.cell(98, 6.5, _sanitize_latin1(title_short), border=1)
        pdf.cell(22, 6.5, "Short" if v.is_short else "Long", border=1)
        pdf.cell(28, 6.5, f"{v.view_count:,}", border=1)
        pdf.cell(22, 6.5, f"{v.engagement_rate:.2f}%", border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    return bytes(pdf.output())
