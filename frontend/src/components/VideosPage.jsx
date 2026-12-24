import React, { useMemo, useState } from 'react';
import { Search, Flame, ExternalLink, ArrowUpDown } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { formatCompactNumber, formatDateShort, formatFullNumber } from '../utils/formatters';

export default function VideosPage({ data }) {
  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState('all'); // all | shorts | long
  const [sortBy, setSortBy] = useState('views'); // views | likes | comments | engagement | date | outlier

  const filteredVideos = useMemo(() => {
    let list = [...data.videos];
    if (formatFilter === 'shorts') list = list.filter((v) => v.is_short);
    if (formatFilter === 'long') list = list.filter((v) => !v.is_short);

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((v) => v.title.toLowerCase().includes(q));
    }

    list.sort((a, b) => {
      if (sortBy === 'views') return b.view_count - a.view_count;
      if (sortBy === 'likes') return b.like_count - a.like_count;
      if (sortBy === 'comments') return b.comment_count - a.comment_count;
      if (sortBy === 'engagement') return b.engagement_rate - a.engagement_rate;
      if (sortBy === 'outlier') return b.outlier_score - a.outlier_score;
      if (sortBy === 'date') return new Date(b.published_at) - new Date(a.published_at);
      return 0;
    });

    return list;
  }, [data.videos, formatFilter, search, sortBy]);

  const rankingChartData = useMemo(() => {
    return filteredVideos.slice(0, 8).map((v) => ({
      name: v.title.length > 28 ? `${v.title.slice(0, 28)}...` : v.title,
      views: v.view_count,
    }));
  }, [filteredVideos]);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Horizontal Ranking Chart */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <div className="mb-4">
          <h2 className="font-display font-bold text-base text-slate-900">
            Best-Performing Videos Ranking
          </h2>
          <p className="text-xs text-slate-500">
            Horizontal ranking based on current filter &amp; sort selection
          </p>
        </div>
        <div className="h-72">
          {rankingChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rankingChartData}
                layout="vertical"
                margin={{ top: 5, right: 24, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatCompactNumber(v)}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={180}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => [formatFullNumber(v), 'Views']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0' }}
                />
                <Bar dataKey="views" fill="#DC2626" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              No videos match the current filter.
            </div>
          )}
        </div>
      </div>

      {/* Filters & Video Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search videos by title..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Format Filter */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {[
                ['all', 'All'],
                ['shorts', 'Shorts'],
                ['long', 'Long-form'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFormatFilter(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    formatFilter === key
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Sort Select */}
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="w-4 h-4 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none"
              >
                <option value="views">Sort: Most Viewed</option>
                <option value="engagement">Sort: Engagement Rate</option>
                <option value="likes">Sort: Most Likes</option>
                <option value="comments">Sort: Most Comments</option>
                <option value="outlier">Sort: Outlier Score</option>
                <option value="date">Sort: Newest</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200/80">
                <th className="py-3.5 px-4">Rank</th>
                <th className="py-3.5 px-4">Video</th>
                <th className="py-3.5 px-4">Format</th>
                <th className="py-3.5 px-4 text-right">Views</th>
                <th className="py-3.5 px-4 text-right">Likes</th>
                <th className="py-3.5 px-4 text-right">Comments</th>
                <th className="py-3.5 px-4 text-right">Eng. Rate</th>
                <th className="py-3.5 px-4">Published</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredVideos.map((v) => (
                <tr key={v.video_id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-display font-bold text-slate-500">
                    #{v.performance_rank}
                  </td>
                  <td className="py-3.5 px-4 max-w-sm">
                    <div className="flex items-center gap-3">
                      <div className="relative w-24 h-14 rounded-lg overflow-hidden bg-slate-200 shrink-0">
                        {v.thumbnail_url && (
                          <img
                            src={v.thumbnail_url}
                            alt={v.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-slate-950/80 text-[10px] font-semibold text-white">
                          {v.duration_formatted}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <a
                          href={v.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-slate-900 hover:text-red-600 line-clamp-2 inline-flex items-center gap-1"
                        >
                          {v.title}
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-50" />
                        </a>
                        {v.is_outlier && (
                          <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-semibold">
                            <Flame className="w-3 h-3" />
                            Outlier ({v.outlier_score}x median)
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                        v.is_short
                          ? 'bg-red-50 text-red-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {v.is_short ? 'Short' : 'Long-form'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold text-slate-900">
                    {formatFullNumber(v.view_count)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-slate-600">
                    {formatCompactNumber(v.like_count)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-slate-600">
                    {formatCompactNumber(v.comment_count)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold text-emerald-700">
                    {v.engagement_rate.toFixed(2)}%
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                    {formatDateShort(v.published_at)}
                  </td>
                </tr>
              ))}
              {filteredVideos.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-sm">
                    No videos found matching your search or filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
