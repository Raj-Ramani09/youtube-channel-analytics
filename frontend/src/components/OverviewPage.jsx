import React, { useState } from 'react';
import {
  Users,
  Eye,
  Video,
  BarChart2,
  Heart,
  Sparkles,
  CalendarClock,
  Flame,
  CheckCircle2,
  Lightbulb,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import KpiCard from './KpiCard';
import { formatCompactNumber, formatFullNumber } from '../utils/formatters';

const DONUT_COLORS = ['#DC2626', '#0F172A'];

export default function OverviewPage({ data }) {
  const [timeframe, setTimeframe] = useState('monthly');

  const { kpis, content_mix, publishing_frequency, videos, insights } = data;
  const timeline =
    timeframe === 'daily'
      ? data.daily_timeline
      : timeframe === 'weekly'
      ? data.weekly_timeline
      : data.monthly_timeline;

  const donutData = [
    { name: 'Shorts', value: content_mix.shorts_count },
    { name: 'Long-form', value: content_mix.long_form_count },
  ].filter((d) => d.value > 0);

  const topVideosBar = videos.slice(0, 6).map((v) => ({
    name: v.title.length > 22 ? `${v.title.slice(0, 22)}...` : v.title,
    views: v.view_count,
    engagement: v.engagement_rate,
  }));

  return (
    <div className="space-y-6 animate-fade-up">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <KpiCard
          title="Total Subscribers"
          value={
            data.channel.hidden_subscriber_count
              ? 'Hidden'
              : formatCompactNumber(kpis.total_subscribers)
          }
          subtext={kpis.comparison_note}
          delta={kpis.subscriber_delta}
          icon={Users}
          accent="red"
        />
        <KpiCard
          title="Total Channel Views"
          value={formatCompactNumber(kpis.total_views)}
          subtext={`${formatFullNumber(kpis.total_views)} lifetime views`}
          delta={kpis.views_delta}
          icon={Eye}
          accent="blue"
        />
        <KpiCard
          title="Total Videos"
          value={formatFullNumber(kpis.total_videos)}
          subtext={`Analyzed latest ${kpis.analyzed_video_count} uploads`}
          icon={Video}
          accent="violet"
        />
        <KpiCard
          title="Avg Views / Video"
          value={formatCompactNumber(kpis.avg_views_per_video)}
          subtext={`Median: ${formatCompactNumber(kpis.median_views_per_video)}`}
          icon={BarChart2}
          accent="amber"
        />
        <KpiCard
          title="Engagement Rate"
          value={`${kpis.engagement_rate.toFixed(2)}%`}
          subtext="Likes + Comments / Views"
          icon={Heart}
          accent="emerald"
          tooltip={kpis.engagement_formula}
        />
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Area Chart: Views Over Time */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Views by Publish Window
              </h2>
              <p className="text-xs text-slate-500">
                Cumulative views of videos grouped by publication date
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {['daily', 'weekly', 'monthly'].map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    timeframe === tf
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72">
            {timeline.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeline} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#DC2626" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#DC2626" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => formatCompactNumber(v)}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [formatFullNumber(value), 'Views']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="views"
                    stroke="#DC2626"
                    strokeWidth={2.5}
                    fill="url(#viewsGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No timeline data available for this range.
              </div>
            )}
          </div>
        </div>

        {/* Donut Chart: Shorts vs Long-Form */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              Shorts vs Long-Form Mix
            </h2>
            <p className="text-xs text-slate-500">
              Distribution across {kpis.analyzed_video_count} recent uploads
            </p>
          </div>

          <div className="h-52 my-2">
            {donutData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={4}
                  >
                    {donutData.map((entry, idx) => (
                      <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => [`${val} videos`, name]}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No videos to classify.
              </div>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
                Shorts ({content_mix.shorts_count})
              </span>
              <span className="font-semibold text-slate-900">
                {content_mix.shorts_share_pct}% · {formatCompactNumber(content_mix.shorts_avg_views)} avg
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-900" />
                Long-form ({content_mix.long_form_count})
              </span>
              <span className="font-semibold text-slate-900">
                {content_mix.long_form_share_pct}% · {formatCompactNumber(content_mix.long_form_avg_views)} avg
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Performing Videos Bar + Publishing Cadence */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="font-display font-bold text-base text-slate-900">
              Top-Performing Recent Videos
            </h2>
            <p className="text-xs text-slate-500">Highest view counts among analyzed uploads</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topVideosBar} margin={{ top: 10, right: 12, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  interval={0}
                  angle={-10}
                  textAnchor="end"
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatCompactNumber(v)}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => [formatFullNumber(v), 'Views']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0' }}
                />
                <Bar dataKey="views" fill="#0F172A" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Cadence & Outlier Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <CalendarClock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Publishing Frequency
              </h2>
              <p className="text-xs text-slate-500">Upload cadence &amp; consistency</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="text-[11px] font-medium text-slate-500">Videos / Week</div>
              <div className="font-display font-bold text-xl text-slate-900 mt-1">
                {publishing_frequency.videos_per_week}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="text-[11px] font-medium text-slate-500">Avg Gap</div>
              <div className="font-display font-bold text-xl text-slate-900 mt-1">
                {publishing_frequency.avg_days_between_uploads
                  ? `${publishing_frequency.avg_days_between_uploads}d`
                  : '—'}
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-600">
            Most active upload day:{' '}
            <span className="font-semibold text-slate-900">
              {publishing_frequency.most_active_day || 'N/A'}
            </span>
          </div>

          {insights.outlier_highlights.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-red-600 uppercase tracking-wider">
                <Flame className="w-3.5 h-3.5" />
                Viral Outliers Detected
              </div>
              {insights.outlier_highlights.map((item, idx) => (
                <p key={idx} className="text-xs text-slate-600 leading-relaxed">
                  {item}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AI-Powered Performance Summary & Suggestions */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="p-2 rounded-xl bg-red-50 text-red-600">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              AI Performance Summary &amp; Content Suggestions
            </h2>
            <p className="text-xs text-slate-500">
              Data-driven insights computed from actual channel statistics
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200/60">
          {insights.summary}
        </p>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Key Strengths
            </div>
            {insights.strengths.map((s, i) => (
              <div key={i} className="text-sm text-slate-700 flex items-start gap-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span>{s}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4" />
              Actionable Suggestions
            </div>
            {insights.suggestions.map((s, i) => (
              <div key={i} className="text-sm text-slate-700 flex items-start gap-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                <span>{s}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
