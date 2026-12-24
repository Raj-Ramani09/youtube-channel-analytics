import React from 'react';
import { FileText, FileSpreadsheet, Download, Calendar, CheckCircle2 } from 'lucide-react';
import { getReportDownloadUrl } from '../api/client';
import { formatCompactNumber, formatFullNumber } from '../utils/formatters';

export default function ReportsPage({ data, currentQuery }) {
  const isDemo = data.availability.is_demo;
  const queryParam = isDemo ? (data.channel.channel_id.includes('DEVPULSE') ? 'devpulse' : 'techcraft') : currentQuery;
  const generatedAt = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const pdfUrl = getReportDownloadUrl('pdf', queryParam, isDemo);
  const csvUrl = getReportDownloadUrl('csv', queryParam, isDemo);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-lg text-slate-900">
            Export Channel Analytics Reports
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Download formatted executive PDF summaries or raw video performance CSV datasets.
          </p>
          <div className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            Report Generation Date: <span className="font-semibold text-slate-900">{generatedAt}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={pdfUrl}
            download
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            Download PDF Report
          </a>
          <a
            href={csvUrl}
            download
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export CSV Data
          </a>
        </div>
      </div>

      {/* Report Preview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-red-50 text-red-600">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-slate-900">
                Executive PDF Report Contents
              </h3>
              <p className="text-xs text-slate-500">Ready to share with clients or stakeholders</p>
            </div>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-600">
            {[
              `Channel KPIs for ${data.channel.title}`,
              'Shorts vs Long-form performance breakdown',
              'AI-generated performance summary & recommendations',
              'Top 12 videos ranked by views & engagement rate',
              `Explicit data source badge (${isDemo ? 'Demo Mode' : 'YouTube Data API v3'})`,
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-slate-100 text-slate-800">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-slate-900">
                CSV Dataset Summary
              </h3>
              <p className="text-xs text-slate-500">
                {data.videos.length} analyzed video rows ready for Excel or BI tools
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="text-xs text-slate-500">Subscribers</div>
              <div className="font-display font-bold text-lg text-slate-900 mt-0.5">
                {formatCompactNumber(data.kpis.total_subscribers)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="text-xs text-slate-500">Total Views</div>
              <div className="font-display font-bold text-lg text-slate-900 mt-0.5">
                {formatCompactNumber(data.kpis.total_views)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="text-xs text-slate-500">Videos Exported</div>
              <div className="font-display font-bold text-lg text-slate-900 mt-0.5">
                {formatFullNumber(data.videos.length)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="text-xs text-slate-500">Engagement Rate</div>
              <div className="font-display font-bold text-lg text-slate-900 mt-0.5">
                {data.kpis.engagement_rate.toFixed(2)}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
