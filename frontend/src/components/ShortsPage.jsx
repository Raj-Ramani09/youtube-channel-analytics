import React from 'react';
import { Zap, Eye, TrendingUp, Award } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from 'recharts';
import KpiCard from './KpiCard';
import { formatCompactNumber, formatDateShort, formatFullNumber } from '../utils/formatters';

export default function ShortsPage({ data }) {
  const shorts = data.videos.filter((v) => v.is_short);
  const { content_mix } = data;
  const topShort = shorts[0] || null;

  const comparisonData = [
    {
      format: 'Shorts',
      avgViews: Math.round(content_mix.shorts_avg_views),
      engagementRate: content_mix.shorts_engagement_rate,
    },
    {
      format: 'Long-form',
      avgViews: Math.round(content_mix.long_form_avg_views),
      engagementRate: content_mix.long_form_engagement_rate,
    },
  ];

  const shortsChartData = shorts.slice(0, 10).map((s) => ({
    name: s.title.length > 20 ? `${s.title.slice(0, 20)}...` : s.title,
    views: s.view_count,
    engagement: s.engagement_rate,
  }));

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Shorts KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Total Shorts"
          value={content_mix.shorts_count}
          subtext={`${content_mix.shorts_share_pct}% of recent uploads`}
          icon={Zap}
          accent="red"
        />
        <KpiCard
          title="Avg Shorts Views"
          value={formatCompactNumber(content_mix.shorts_avg_views)}
          subtext={`Total Shorts views: ${formatCompactNumber(content_mix.shorts_views)}`}
          icon={Eye}
          accent="blue"
        />
        <KpiCard
          title="Shorts Engagement"
          value={`${content_mix.shorts_engagement_rate.toFixed(2)}%`}
          subtext={`Long-form: ${content_mix.long_form_engagement_rate.toFixed(2)}%`}
          icon={TrendingUp}
          accent="emerald"
        />
        <KpiCard
          title="Most Viewed Short"
          value={topShort ? formatCompactNumber(topShort.view_count) : '—'}
          subtext={topShort ? topShort.title : 'No Shorts in recent uploads'}
          icon={Award}
          accent="amber"
        />
      </div>

      {shorts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center">
          <Zap className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display font-bold text-lg text-slate-900">
            No Shorts Detected in Recent Uploads
          </h3>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            None of the analyzed recent videos matched YouTube Shorts criteria (&le; 60s or
            tagged #shorts).
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Shorts Views Chart */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
              <h2 className="font-display font-bold text-base text-slate-900">
                Shorts Views Breakdown
              </h2>
              <p className="text-xs text-slate-500 mb-4">Top 10 Shorts by view count</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={shortsChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: '#64748B' }}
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
                    <Bar dataKey="views" fill="#DC2626" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Shorts vs Long-Form Comparison */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
              <h2 className="font-display font-bold text-base text-slate-900">
                Shorts vs Long-Form Avg Views
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Average views per upload by content format
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="format" tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => formatCompactNumber(v)}
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(v) => [formatFullNumber(v), 'Avg Views']}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0' }}
                    />
                    <Bar dataKey="avgViews" fill="#0F172A" radius={[8, 8, 0, 0]} barSize={64} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Shorts Engagement Line Chart */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
            <h2 className="font-display font-bold text-base text-slate-900">
              Shorts Engagement Rate Trend
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Engagement rate (%) across top-performing Shorts
            </p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={shortsChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v) => [`${v}%`, 'Engagement']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0' }}
                  />
                  <Line type="monotone" dataKey="engagement" stroke="#10B981" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Shorts List */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
            <h2 className="font-display font-bold text-base text-slate-900 mb-4">
              Shorts Leaderboard
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {shorts.map((s) => (
                <div
                  key={s.video_id}
                  className="flex items-center gap-4 p-3.5 rounded-xl border border-slate-200/70 hover:bg-slate-50 transition-colors"
                >
                  <img
                    src={s.thumbnail_url}
                    alt={s.title}
                    className="w-20 h-14 rounded-lg object-cover bg-slate-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-900 truncate">{s.title}</div>
                    <div className="text-xs text-slate-500 mt-1">
                      {formatFullNumber(s.view_count)} views · {s.engagement_rate.toFixed(2)}% eng ·{' '}
                      {formatDateShort(s.published_at)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
