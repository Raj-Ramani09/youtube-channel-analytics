import React, { useState } from 'react';
import {
  Youtube,
  Search,
  Sparkles,
  BarChart3,
  Zap,
  GitCompare,
  FileDown,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
  Play,
  Loader2,
} from 'lucide-react';

const FEATURES = [
  {
    icon: BarChart3,
    title: 'Real-Time Channel KPIs',
    desc: 'Inspect subscribers, total views, average views per upload, and transparently defined engagement rates.',
  },
  {
    icon: Zap,
    title: 'Shorts vs Long-Form Split',
    desc: 'Automatically classify YouTube Shorts and compare their reach and engagement against long-form videos.',
  },
  {
    icon: TrendingUp,
    title: 'Outlier & Growth Detection',
    desc: 'Spot viral outlier videos using statistical Z-score & median ratios, plus track historical snapshots.',
  },
  {
    icon: GitCompare,
    title: 'Side-by-Side Comparison',
    desc: 'Benchmark any two public YouTube channels across subscriber scale, cadence, and engagement.',
  },
  {
    icon: Sparkles,
    title: 'AI Performance Summaries',
    desc: 'Actionable content recommendations grounded strictly in your channel’s real performance metrics.',
  },
  {
    icon: FileDown,
    title: 'PDF & CSV Reports',
    desc: 'Export polished executive PDF summaries and full video performance CSV datasets in one click.',
  },
];

export default function LandingPage({
  onSearchChannel,
  onStartDemo,
  onConnectOAuth,
  loading,
  error,
}) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      onSearchChannel(query.trim());
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-600 flex items-center justify-center shadow-md shadow-red-600/20">
              <Youtube className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-slate-900">
              YouTube Analytics <span className="text-red-600">Pro</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition-colors">
              Features
            </a>
            <a href="#preview" className="hover:text-slate-900 transition-colors">
              Dashboard Preview
            </a>
            <a href="#about" className="hover:text-slate-900 transition-colors">
              About & Accuracy
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={onStartDemo}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Demo Mode
            </button>
            <button
              onClick={onConnectOAuth}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-xs cursor-pointer"
            >
              Connect Channel
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-50 via-slate-50 to-slate-50" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center animate-fade-up">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-xs text-xs font-semibold text-slate-700 mb-6">
            <ShieldCheck className="w-4 h-4 text-red-600" />
            Official YouTube Data API v3 &amp; Analytics API
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
            Understand Your YouTube Growth.{' '}
            <span className="text-red-600">Make Smarter Decisions.</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Search any public YouTube channel to uncover video rankings, Shorts vs Long-form ROI,
            statistical outliers, publishing cadence, and exportable PDF/CSV reports.
          </p>

          {/* Search Bar */}
          <form
            onSubmit={handleSubmit}
            className="mt-9 max-w-2xl mx-auto bg-white p-2 rounded-2xl shadow-lg shadow-slate-200/70 border border-slate-200 flex flex-col sm:flex-row gap-2"
          >
            <div className="flex-1 flex items-center gap-3 px-3">
              <Search className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter YouTube URL, @handle, or Channel ID (e.g. @mkbhd)"
                className="w-full py-2.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold text-sm transition-colors shadow-md shadow-red-600/20 cursor-pointer shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  Explore Analytics
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="mt-4 max-w-2xl mx-auto p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm text-left">
              {error}
            </div>
          )}

          {/* Quick Actions / Examples */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500">
            <span>Try instant sample:</span>
            <button
              type="button"
              onClick={onStartDemo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-red-300 hover:text-red-600 font-semibold text-slate-700 transition-colors cursor-pointer shadow-2xs"
            >
              <Play className="w-3.5 h-3.5 text-red-600 fill-red-600" />
              Launch Interactive Demo Mode
            </button>
            <span>or search</span>
            {['@MrBeast', '@mkbhd', '@veritasium'].map((handle) => (
              <button
                key={handle}
                type="button"
                onClick={() => {
                  setQuery(handle);
                  onSearchChannel(handle);
                }}
                className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors cursor-pointer"
              >
                {handle}
              </button>
            ))}
          </div>
        </div>

        {/* Product Dashboard Preview */}
        <div id="preview" className="mt-16 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl bg-slate-900 p-3 sm:p-4 shadow-2xl shadow-slate-900/20 border border-slate-800">
            <div className="rounded-2xl bg-slate-50 overflow-hidden border border-slate-200">
              <div className="flex flex-col md:flex-row">
                {/* Mini Dark Sidebar */}
                <div className="md:w-52 bg-slate-900 text-slate-300 p-4 space-y-2 shrink-0">
                  <div className="flex items-center gap-2 text-white font-semibold text-xs pb-3 border-b border-slate-800">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                    Analytics Workspace
                  </div>
                  {['Overview', 'Video Analytics', 'Shorts Analytics', 'Audience', 'Growth Analysis', 'Reports'].map(
                    (item, i) => (
                      <div
                        key={item}
                        className={`px-3 py-2 rounded-lg text-xs font-medium ${
                          i === 0 ? 'bg-red-600 text-white' : 'text-slate-400'
                        }`}
                      >
                        {item}
                      </div>
                    ),
                  )}
                </div>

                {/* Mini Dashboard Content */}
                <div className="flex-1 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-red-600">
                        Live Preview
                      </div>
                      <div className="font-display font-bold text-lg text-slate-900">
                        Channel Performance Overview
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                      Sample Preview
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      ['Subscribers', '482.5K'],
                      ['Total Views', '64.8M'],
                      ['Avg Views / Video', '243.7K'],
                      ['Engagement Rate', '5.84%'],
                    ].map(([label, val]) => (
                      <div key={label} className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                        <div className="text-[11px] font-medium text-slate-500">{label}</div>
                        <div className="font-display font-bold text-lg text-slate-900 mt-1">{val}</div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2 bg-white p-4 rounded-xl border border-slate-200/80 h-32 flex flex-col justify-between">
                      <div className="text-xs font-semibold text-slate-700">Views Trend by Publish Window</div>
                      <div className="flex items-end gap-2 h-16">
                        {[38, 52, 46, 74, 65, 92, 84, 100].map((h, idx) => (
                          <div
                            key={idx}
                            style={{ height: `${h}%` }}
                            className="flex-1 rounded-t-md bg-gradient-to-t from-red-600 to-red-400"
                          />
                        ))}
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200/80 h-32 flex flex-col justify-between">
                      <div className="text-xs font-semibold text-slate-700">Shorts vs Long-Form</div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500">Shorts</span>
                          <span className="font-semibold text-slate-900">36%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full w-[36%] bg-red-600 rounded-full" />
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500">Long-form</span>
                          <span className="font-semibold text-slate-900">64%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section id="features" className="py-16 sm:py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-display text-3xl font-bold text-slate-900">
              Built for Creators, Strategists &amp; Media Teams
            </h2>
            <p className="mt-3 text-slate-600">
              Every metric is computed directly from official YouTube APIs using Pandas and NumPy—no
              guesswork, no fabricated numbers.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="p-6 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:border-red-200 hover:bg-white hover:shadow-md transition-all"
                >
                  <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-slate-900">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="about" className="mt-auto bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 text-white font-display font-bold text-base">
              <Youtube className="w-5 h-5 text-red-500" />
              YouTube Analytics Pro
            </div>
            <p className="mt-3 text-sm leading-relaxed">
              A full-stack creator analytics platform powered by FastAPI, Pandas, NumPy, React, and
              the official YouTube Data &amp; Analytics APIs.
            </p>
          </div>
          <div>
            <div className="text-sm font-semibold text-white">Data Transparency</div>
            <p className="mt-3 text-sm leading-relaxed">
              Public channel lookups use YouTube Data API v3. Private watch-time and retention
              require explicit channel-owner Google OAuth consent.
            </p>
          </div>
          <div>
            <div className="text-sm font-semibold text-white">Contact &amp; Support</div>
            <p className="mt-3 text-sm">support@ytanalyticspro.local</p>
            <p className="mt-1 text-xs text-slate-500">
              © {new Date().getFullYear()} YouTube Analytics Pro. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
