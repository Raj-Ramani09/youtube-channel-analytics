import React, { useEffect, useState } from 'react';
import { Lock, Link2, Users, Clock, Eye, ShieldAlert, Loader2 } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import KpiCard from './KpiCard';
import { fetchPrivateAnalytics } from '../api/client';
import { formatCompactNumber, formatFullNumber, formatSecondsToMinSec } from '../utils/formatters';

export default function AudiencePage({ data, sessionId, oauthStatus, onConnectOAuth }) {
  const [privateData, setPrivateData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (oauthStatus?.connected && sessionId) {
      setLoading(true);
      fetchPrivateAnalytics(sessionId, 28)
        .then((res) => {
          if (active) setPrivateData(res);
        })
        .catch(() => {
          if (active) setPrivateData(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setPrivateData(null);
    }
    return () => {
      active = false;
    };
  }, [oauthStatus?.connected, sessionId]);

  const { kpis } = data;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Public Audience Metrics */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              Public Audience &amp; Engagement Metrics
            </h2>
            <p className="text-xs text-slate-500">
              Available for any public channel via YouTube Data API v3
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
            Public Data
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard
            title="Subscribers"
            value={
              data.channel.hidden_subscriber_count
                ? 'Hidden'
                : formatCompactNumber(kpis.total_subscribers)
            }
            subtext={kpis.comparison_note}
            icon={Users}
            accent="red"
          />
          <KpiCard
            title="Lifetime Channel Views"
            value={formatCompactNumber(kpis.total_views)}
            subtext={`${formatFullNumber(kpis.total_views)} total`}
            icon={Eye}
            accent="blue"
          />
          <KpiCard
            title="Recent Engagement Rate"
            value={`${kpis.engagement_rate.toFixed(2)}%`}
            subtext="Likes + Comments / Views"
            icon={Users}
            accent="emerald"
          />
        </div>
      </div>

      {/* Private Owner-Only YouTube Analytics API */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-slate-900 text-white">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Private Owner-Only Audience Analytics
              </h2>
              <p className="text-xs text-slate-500">
                Watch time, average view duration, and daily subscriber gains via YouTube Analytics
                API
              </p>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              oauthStatus?.connected
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {oauthStatus?.connected ? 'Authorized Owner Session' : 'Owner Authorization Required'}
          </span>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading private YouTube Analytics data...
          </div>
        ) : oauthStatus?.connected && privateData?.daily_metrics?.length > 0 ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCard
                title="Watch Time (28d)"
                value={`${privateData.total_watch_time_hours?.toLocaleString()} hrs`}
                icon={Clock}
                accent="blue"
              />
              <KpiCard
                title="Avg View Duration"
                value={formatSecondsToMinSec(privateData.avg_view_duration_seconds)}
                icon={Clock}
                accent="violet"
              />
              <KpiCard
                title="Net Subscribers (28d)"
                value={
                  privateData.net_subscribers_gained >= 0
                    ? `+${privateData.net_subscribers_gained.toLocaleString()}`
                    : privateData.net_subscribers_gained.toLocaleString()
                }
                icon={Users}
                accent="emerald"
              />
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={privateData.daily_metrics}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0' }} />
                  <Area
                    type="monotone"
                    dataKey="estimated_minutes_watched"
                    name="Watch Minutes"
                    stroke="#2563EB"
                    fill="#DBEAFE"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-8 text-center">
            <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h3 className="font-display font-bold text-base text-slate-900">
              Private Audience Insights Are Not Publicly Accessible
            </h3>
            <p className="mt-2 text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              {privateData?.message ||
                'YouTube does not expose audience retention, watch time, demographics, or traffic sources for external channels. Connect your own channel with Google OAuth to unlock real private reports.'}
            </p>
            {!oauthStatus?.connected && (
              <button
                onClick={onConnectOAuth}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Link2 className="w-4 h-4 text-red-400" />
                Connect Your YouTube Channel (Google OAuth)
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
