import React, { useState } from 'react';
import { TrendingUp, ArrowUpRight, ArrowDownRight, Info } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { formatCompactNumber, formatFullNumber } from '../utils/formatters';

export default function GrowthPage({ data }) {
  const [timeframe, setTimeframe] = useState('weekly');
  const { snapshots, period_comparison, videos } = data;

  const timeline =
    timeframe === 'daily'
      ? data.daily_timeline
      : timeframe === 'weekly'
      ? data.weekly_timeline
      : data.monthly_timeline;

  const hasSnapshots = snapshots && snapshots.length >= 2;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Period Comparison Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              Period-over-Period Comparison
            </h2>
            <p className="text-xs text-slate-500">{period_comparison.note}</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
            {period_comparison.current_label} vs {period_comparison.previous_label}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/60">
            <div className="text-xs font-medium text-slate-500">Views (Last 30d Uploads)</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold text-slate-900">
                {formatCompactNumber(period_comparison.current_views)}
              </span>
              {period_comparison.views_change_pct !== null && (
                <span
                  className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full ${
                    period_comparison.views_change_pct >= 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {period_comparison.views_change_pct >= 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                  {period_comparison.views_change_pct}%
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Prior 30d: {formatCompactNumber(period_comparison.previous_views)}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/60">
            <div className="text-xs font-medium text-slate-500">Videos Published (Last 30d)</div>
            <div className="font-display text-2xl font-bold text-slate-900 mt-1.5">
              {period_comparison.current_videos}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Prior 30d: {period_comparison.previous_videos} uploads
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/60">
            <div className="text-xs font-medium text-slate-500">Avg Engagement (Last 30d)</div>
            <div className="font-display text-2xl font-bold text-slate-900 mt-1.5">
              {period_comparison.current_avg_engagement.toFixed(2)}%
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Prior 30d: {period_comparison.previous_avg_engagement.toFixed(2)}%
            </div>
          </div>
        </div>
      </div>

      {/* Subscriber Growth Chart (Recorded Snapshots) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              Subscriber Growth (Recorded Snapshots)
            </h2>
            <p className="text-xs text-slate-500">
              Real point-in-time snapshots stored in the database
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
            {snapshots.length} snapshot{snapshots.length === 1 ? '' : 's'}
          </span>
        </div>

        {hasSnapshots ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={snapshots}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="recorded_at" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  domain={['auto', 'auto']}
                  tickFormatter={(v) => formatCompactNumber(v)}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => [formatFullNumber(v), 'Subscribers']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0' }}
                />
                <Line
                  type="monotone"
                  dataKey="subscriber_count"
                  stroke="#DC2626"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#DC2626' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="p-6 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start gap-3">
            <Info className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
            <div className="text-sm text-slate-600">
              <span className="font-semibold text-slate-900">
                Historical subscriber series not yet accumulated.
              </span>{' '}
              The public YouTube Data API only returns the current subscriber count. A baseline
              snapshot has been saved today—revisit or refresh this channel over multiple days to
              plot real subscriber growth.
            </div>
          </div>
        )}
      </div>

      {/* Views & Engagement Timeline */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              Views &amp; Engagement Trend
            </h2>
            <p className="text-xs text-slate-500">Aggregated by video publication date</p>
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

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timeline}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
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
              <Area type="monotone" dataKey="views" stroke="#0F172A" fill="#E2E8F0" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Best Performing Videos */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-red-600" />
          <h2 className="font-display font-bold text-base text-slate-900">
            Top 5 Growth Drivers
          </h2>
        </div>
        <div className="space-y-3">
          {videos.slice(0, 5).map((v) => (
            <div
              key={v.video_id}
              className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200/60"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-display font-bold text-sm text-slate-400 w-6">
                  #{v.performance_rank}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">{v.title}</div>
                  <div className="text-xs text-slate-500">
                    {v.is_short ? 'Short' : 'Long-form'} · {v.engagement_rate.toFixed(2)}% engagement
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-display font-bold text-sm text-slate-900">
                  {formatCompactNumber(v.view_count)} views
                </div>
                <div className="text-[11px] text-slate-500">{v.outlier_score}x median</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
