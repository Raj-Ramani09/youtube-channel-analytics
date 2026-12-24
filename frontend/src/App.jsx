import React, { useEffect, useState } from 'react';
import {
  Search,
  RefreshCw,
  Menu,
  AlertTriangle,
  Database,
  Loader2,
  FlaskConical,
} from 'lucide-react';
import {
  disconnectOAuth,
  fetchChannelAnalytics,
  fetchDemoAnalytics,
  fetchOAuthStatus,
  startOAuthLogin,
} from './api/client';
import LandingPage from './components/LandingPage';
import Sidebar from './components/Sidebar';
import OverviewPage from './components/OverviewPage';
import VideosPage from './components/VideosPage';
import ShortsPage from './components/ShortsPage';
import AudiencePage from './components/AudiencePage';
import GrowthPage from './components/GrowthPage';
import ComparePage from './components/ComparePage';
import ReportsPage from './components/ReportsPage';

const TAB_TITLES = {
  overview: 'Analytics Dashboard',
  videos: 'Video Analytics',
  shorts: 'Shorts Analytics',
  audience: 'Audience Insights',
  growth: 'Growth Analysis',
  compare: 'Compare Channels',
  reports: 'Export & Reports',
};

export default function App() {
  const [view, setView] = useState('landing'); // 'landing' | 'dashboard'
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [currentQuery, setCurrentQuery] = useState('');
  const [channelData, setChannelData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [sessionId, setSessionId] = useState(() => localStorage.getItem('yt_oauth_session') || '');
  const [oauthStatus, setOauthStatus] = useState({ configured: false, connected: false });

  // Handle OAuth callback query params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthSession = params.get('oauth_session');
    const oauthErr = params.get('oauth_error');
    if (oauthSession) {
      localStorage.setItem('yt_oauth_session', oauthSession);
      setSessionId(oauthSession);
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (oauthErr) {
      setError(`Google OAuth error: ${oauthErr}`);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  useEffect(() => {
    fetchOAuthStatus(sessionId)
      .then(setOauthStatus)
      .catch(() => setOauthStatus({ configured: false, connected: false }));
  }, [sessionId]);

  const handleSearchChannel = async (query, refresh = false) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchChannelAnalytics(query, { refresh, sessionId });
      setChannelData(data);
      setCurrentQuery(query);
      setSearchInput(query);
      setView('dashboard');
    } catch (err) {
      setError(err.message || 'Unable to fetch channel analytics.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartDemo = async (demoChannel = 'techcraft') => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDemoAnalytics(demoChannel);
      setChannelData(data);
      setCurrentQuery(demoChannel);
      setSearchInput(data.channel.handle || data.channel.title);
      setView('dashboard');
    } catch (err) {
      setError(err.message || 'Unable to load demo data.');
    } finally {
      setLoading(false);
    }
  };

  const handleConnectOAuth = async () => {
    setError('');
    try {
      const { auth_url } = await startOAuthLogin();
      window.location.href = auth_url;
    } catch (err) {
      setError(err.message || 'Google OAuth is not configured on the backend.');
    }
  };

  const handleDisconnectOAuth = async () => {
    if (sessionId) {
      await disconnectOAuth(sessionId).catch(() => {});
    }
    localStorage.removeItem('yt_oauth_session');
    setSessionId('');
    setOauthStatus((prev) => ({ ...prev, connected: false, channel_id: null, channel_title: null }));
  };

  if (view === 'landing' || !channelData) {
    return (
      <LandingPage
        onSearchChannel={(q) => handleSearchChannel(q, false)}
        onStartDemo={() => handleStartDemo('techcraft')}
        onConnectOAuth={handleConnectOAuth}
        loading={loading}
        error={error}
      />
    );
  }

  const isDemo = channelData.availability.is_demo;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onGoHome={() => setView('landing')}
        channelData={channelData}
        oauthStatus={oauthStatus}
        onConnectOAuth={handleConnectOAuth}
        onDisconnectOAuth={handleDisconnectOAuth}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Demo Mode Banner */}
        {isDemo && (
          <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 shrink-0" />
              <span>
                DEMO MODE — Displaying sample data for demonstration. Search any real YouTube
                channel above when your API key is configured.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleStartDemo('techcraft')}
                className="px-2.5 py-1 rounded-md bg-slate-900/10 hover:bg-slate-900/20 text-xs cursor-pointer"
              >
                Sample A
              </button>
              <button
                onClick={() => handleStartDemo('devpulse')}
                className="px-2.5 py-1 rounded-md bg-slate-900/10 hover:bg-slate-900/20 text-xs cursor-pointer"
              >
                Sample B
              </button>
            </div>
          </div>
        )}

        {/* Top Dashboard Header */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display font-bold text-base sm:text-lg text-slate-900">
                {TAB_TITLES[activeTab]}
              </h1>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Database className="w-3 h-3" />
                  {isDemo ? 'Sample Demo Dataset' : 'YouTube Data API v3'}
                </span>
                {channelData.availability.cached && <span>· Cached</span>}
              </div>
            </div>
          </div>

          {/* Quick Channel Search */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (searchInput.trim()) handleSearchChannel(searchInput.trim(), false);
            }}
            className="flex items-center gap-2 flex-1 max-w-md justify-end"
          >
            <div className="relative flex-1 hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search channel URL, @handle, or ID..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-red-500 bg-slate-50/50"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Analyze'}
            </button>
            {!isDemo && (
              <button
                type="button"
                onClick={() => handleSearchChannel(currentQuery, true)}
                disabled={loading}
                title="Bypass cache and refresh"
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
          </form>
        </header>

        {/* Error Alert */}
        {error && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Active Page */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeTab === 'overview' && <OverviewPage data={channelData} />}
          {activeTab === 'videos' && <VideosPage data={channelData} />}
          {activeTab === 'shorts' && <ShortsPage data={channelData} />}
          {activeTab === 'audience' && (
            <AudiencePage
              data={channelData}
              sessionId={sessionId}
              oauthStatus={oauthStatus}
              onConnectOAuth={handleConnectOAuth}
            />
          )}
          {activeTab === 'growth' && <GrowthPage data={channelData} />}
          {activeTab === 'compare' && (
            <ComparePage currentChannelQuery={currentQuery} isDemo={isDemo} />
          )}
          {activeTab === 'reports' && (
            <ReportsPage data={channelData} currentQuery={currentQuery} />
          )}
        </main>
      </div>
    </div>
  );
}
