import React, { useState } from 'react';
import { GitCompare, Loader2, Sparkles } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { compareChannels } from '../api/client';
import { formatCompactNumber } from '../utils/formatters';

export default function ComparePage({ currentChannelQuery, isDemo }) {
  const [channelA, setChannelA] = useState(
    isDemo ? 'techcraft' : currentChannelQuery || '@mkbhd',
  );
  const [channelB, setChannelB] = useState(isDemo ? 'devpulse' : '@veritasium');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCompare = async (e, useDemo = isDemo) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await compareChannels(channelA, channelB, { demo: useDemo });
      setResult(res);
    } catch (err) {
      setError(err.message || 'Failed to compare channels.');
    } finally {
      setLoading(false);
    }
  };

  const chartData = result
    ? [
        {
          metric: 'Avg Views / Video',
          [result.channel_a.channel.title]: Math.round(result.channel_a.kpis.avg_views_per_video),
          [result.channel_b.channel.title]: Math.round(result.channel_b.kpis.avg_views_per_video),
        },
        {
          metric: 'Shorts Avg Views',
          [result.channel_a.channel.title]: Math.round(result.channel_a.content_mix.shorts_avg_views),
          [result.channel_b.channel.title]: Math.round(result.channel_b.content_mix.shorts_avg_views),
        },
        {
          metric: 'Long-Form Avg Views',
          [result.channel_a.channel.title]: Math.round(result.channel_a.content_mix.long_form_avg_views),
          [result.channel_b.channel.title]: Math.round(result.channel_b.content_mix.long_form_avg_views),
        },
      ]
    : [];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Compare Form */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              Compare Two YouTube Channels
            </h2>
            <p className="text-xs text-slate-500">
              Enter any two channel handles, URLs, or IDs to benchmark performance side-by-side
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setChannelA('techcraft');
              setChannelB('devpulse');
              handleCompare(null, true);
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-semibold transition-colors cursor-pointer"
          >
            Load Demo Comparison
          </button>
        </div>

        <form onSubmit={(e) => handleCompare(e, false)} className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            type="text"
            value={channelA}
            onChange={(e) => setChannelA(e.target.value)}
            placeholder="Channel A (@handle or URL)"
            className="md:col-span-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-red-500"
          />
          <input
            type="text"
            value={channelB}
            onChange={(e) => setChannelB(e.target.value)}
            placeholder="Channel B (@handle or URL)"
            className="md:col-span-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-red-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitCompare className="w-4 h-4" />}
            Compare
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}
      </div>

      {result && (
        <>
          {/* Summary */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-red-600" />
              <h3 className="font-display font-bold text-base text-slate-900">
                Comparison Highlights
              </h3>
            </div>
            <ul className="space-y-2 text-sm text-slate-700">
              {result.comparison_summary.map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Side-by-side Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Metric</th>
                  <th className="py-3.5 px-5">{result.channel_a.channel.title}</th>
                  <th className="py-3.5 px-5">{result.channel_b.channel.title}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  [
                    'Total Subscribers',
                    formatCompactNumber(result.channel_a.kpis.total_subscribers),
                    formatCompactNumber(result.channel_b.kpis.total_subscribers),
                  ],
                  [
                    'Total Channel Views',
                    formatCompactNumber(result.channel_a.kpis.total_views),
                    formatCompactNumber(result.channel_b.kpis.total_views),
                  ],
                  [
                    'Avg Views / Video',
                    formatCompactNumber(result.channel_a.kpis.avg_views_per_video),
                    formatCompactNumber(result.channel_b.kpis.avg_views_per_video),
                  ],
                  [
                    'Engagement Rate',
                    `${result.channel_a.kpis.engagement_rate.toFixed(2)}%`,
                    `${result.channel_b.kpis.engagement_rate.toFixed(2)}%`,
                  ],
                  [
                    'Publishing Cadence',
                    `${result.channel_a.publishing_frequency.videos_per_week} / wk`,
                    `${result.channel_b.publishing_frequency.videos_per_week} / wk`,
                  ],
                  [
                    'Shorts Share',
                    `${result.channel_a.content_mix.shorts_share_pct}%`,
                    `${result.channel_b.content_mix.shorts_share_pct}%`,
                  ],
                ].map(([label, valA, valB]) => (
                  <tr key={label} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-medium text-slate-600">{label}</td>
                    <td className="py-3.5 px-5 font-semibold text-slate-900">{valA}</td>
                    <td className="py-3.5 px-5 font-semibold text-slate-900">{valB}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Chart */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
            <h3 className="font-display font-bold text-base text-slate-900 mb-4">
              Average Views Comparison
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => formatCompactNumber(v)}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0' }} />
                  <Legend />
                  <Bar dataKey={result.channel_a.channel.title} fill="#DC2626" radius={[8, 8, 0, 0]} />
                  <Bar dataKey={result.channel_b.channel.title} fill="#0F172A" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
