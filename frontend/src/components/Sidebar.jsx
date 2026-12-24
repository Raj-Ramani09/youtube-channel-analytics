import React from 'react';
import {
  LayoutDashboard,
  PlaySquare,
  Zap,
  Users,
  TrendingUp,
  GitCompare,
  FileText,
  Youtube,
  Home,
  Link2,
  LogOut,
  X,
} from 'lucide-react';
import { formatCompactNumber } from '../utils/formatters';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'videos', label: 'Video Analytics', icon: PlaySquare },
  { id: 'shorts', label: 'Shorts Analytics', icon: Zap },
  { id: 'audience', label: 'Audience', icon: Users },
  { id: 'growth', label: 'Growth Analysis', icon: TrendingUp },
  { id: 'compare', label: 'Compare Channels', icon: GitCompare },
  { id: 'reports', label: 'Reports', icon: FileText },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  onGoHome,
  channelData,
  oauthStatus,
  onConnectOAuth,
  onDisconnectOAuth,
  mobileOpen,
  onCloseMobile,
}) {
  const content = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100 w-64 select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800">
        <button
          onClick={onGoHome}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-red-600 flex items-center justify-center shadow-lg shadow-red-600/25 group-hover:bg-red-500 transition-colors">
            <Youtube className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-display font-bold text-sm tracking-tight text-white leading-tight">
              YouTube Analytics
            </div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-red-400">
              Pro Platform
            </div>
          </div>
        </button>
        {mobileOpen && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Active Channel Pill */}
      {channelData && (
        <div className="mx-3 mt-4 p-3 rounded-xl bg-slate-800/70 border border-slate-700/60">
          <div className="flex items-center gap-3">
            {channelData.channel.thumbnail_url ? (
              <img
                src={channelData.channel.thumbnail_url}
                alt={channelData.channel.title}
                className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-700 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center shrink-0">
                <Youtube className="w-5 h-5 text-slate-300" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">
                {channelData.channel.title}
              </div>
              <div className="text-xs text-slate-400 truncate">
                {formatCompactNumber(channelData.kpis.total_subscribers)} subscribers
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile?.();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                isActive
                  ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Actions: OAuth + Landing */}
      <div className="p-3 border-t border-slate-800 space-y-2">
        {oauthStatus?.connected ? (
          <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-700/40">
            <div className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
              Owner Connected
            </div>
            <div className="text-xs text-slate-200 truncate mt-0.5">
              {oauthStatus.channel_title || 'Authorized Channel'}
            </div>
            <button
              onClick={onDisconnectOAuth}
              className="mt-2 w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Disconnect OAuth
            </button>
          </div>
        ) : (
          <button
            onClick={onConnectOAuth}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-red-400" />
            Connect Channel (OAuth)
          </button>
        )}

        <button
          onClick={onGoHome}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
          Back to Landing Page
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{content}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
