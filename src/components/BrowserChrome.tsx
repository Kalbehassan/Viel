import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Home,
  Plus,
  X,
  Shield,
  ShieldCheck,
  Lock,
  Globe,
  Star,
  Sun,
  Moon,
  Trash2,
  Bookmark,
  Search,
} from 'lucide-react';
import type { BrowserTab, BookmarkItem } from '../types/browser';

interface BrowserChromeProps {
  tabs: BrowserTab[];
  activeTabId: string;
  activeTab: BrowserTab;
  bookmarks: BookmarkItem[];
  darkMode: boolean;
  drawerOpen: boolean;
  blockTrackers: boolean;
  onSelectTab: (id: string) => void;
  onNewTab: () => void;
  onCloseTab: (id: string) => void;
  onNavigate: (input: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onHome: () => void;
  onToggleBookmark: () => void;
  onRemoveBookmark: (id: string) => void;
  onToggleDrawer: () => void;
  onToggleDarkMode: () => void;
  onWipeSession: () => void;
}

export function BrowserChrome({
  tabs,
  activeTabId,
  activeTab,
  bookmarks,
  darkMode,
  drawerOpen,
  blockTrackers,
  onSelectTab,
  onNewTab,
  onCloseTab,
  onNavigate,
  onBack,
  onForward,
  onReload,
  onHome,
  onToggleBookmark,
  onRemoveBookmark,
  onToggleDrawer,
  onToggleDarkMode,
  onWipeSession,
}: BrowserChromeProps) {
  const [addressInput, setAddressInput] = useState(
    activeTab.url === 'veil://home' ? '' : activeTab.url
  );
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setAddressInput(activeTab.url === 'veil://home' ? '' : activeTab.url);
    }
  }, [activeTab.id, activeTab.url, isFocused]);

  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.history.length - 1;
  const isBookmarked =
    activeTab.kind === 'web' &&
    bookmarks.some((b) => b.url === activeTab.url);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = addressInput.trim();
    if (!trimmed) {
      onHome();
      return;
    }
    setIsFocused(false);
    onNavigate(trimmed);
  };

  return (
    <header className="shrink-0 select-none bg-slate-100 dark:bg-[#0D111A] border-b border-slate-200 dark:border-slate-800/90">
      {/* Row 1: Tab Strip & Session Actions */}
      <div className="flex items-center justify-between gap-4 px-3 pt-2 pb-0">
        <div className="flex items-center gap-1 min-w-0 flex-1 overflow-x-auto no-scrollbar">
          {/* Brand Mark */}
          <button
            type="button"
            onClick={onHome}
            className="flex items-center gap-2 px-2.5 py-1.5 mr-2 text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 rounded-md hover:bg-slate-200/70 dark:hover:bg-slate-800/70 transition-colors"
            title="Veil Privacy Browser Home"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-emerald-600 dark:text-emerald-400 shrink-0"
            >
              <path
                d="M12 2.5L4 6.2V11.8C4 16.9 7.4 21.4 12 22.8C16.6 21.4 20 16.9 20 11.8V6.2L12 2.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M8.8 10.5L12 15.8L15.2 10.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-display">Veil</span>
          </button>

          {/* Browser Tabs */}
          {tabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            return (
              <div
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                role="tab"
                aria-selected={isActive}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectTab(tab.id);
                  }
                }}
                className={`group flex items-center gap-2 h-9 px-3 max-w-[210px] min-w-[120px] rounded-t-lg text-xs font-medium cursor-pointer transition-colors shrink-0 border-t border-x ${
                  isActive
                    ? 'bg-white dark:bg-[#141A26] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800 -mb-px z-10'
                    : 'bg-transparent text-slate-600 dark:text-slate-400 border-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.kind === 'onion' ? (
                  <Shield className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                ) : tab.kind === 'search' ? (
                  <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                ) : tab.kind === 'web' ? (
                  <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}

                <span className="truncate flex-1">{tab.title}</span>

                {tabs.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Close ${tab.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(tab.id);
                    }}
                    className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={onNewTab}
            aria-label="New tab"
            title="New Tab"
            className="flex items-center justify-center w-8 h-8 ml-1 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Right Window Controls */}
        <div className="flex items-center gap-2 pb-1.5 shrink-0">
          <button
            type="button"
            onClick={onWipeSession}
            title="Clear all tabs, history, and session metrics"
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Clear Session</span>
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex items-center justify-center w-8 h-8 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Row 2: Navigation & Omnibox Toolbar */}
      <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-[#141A26] border-t border-slate-200 dark:border-slate-800">
        {/* Back / Forward / Reload / Home */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onBack}
            disabled={!canGoBack}
            aria-label="Back"
            title="Back"
            className="flex items-center justify-center w-8 h-8 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onForward}
            disabled={!canGoForward}
            aria-label="Forward"
            title="Forward"
            className="flex items-center justify-center w-8 h-8 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onReload}
            aria-label="Reload"
            title="Reload"
            className="flex items-center justify-center w-8 h-8 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCw
              className={`w-4 h-4 ${activeTab.loading ? 'animate-spin text-emerald-600 dark:text-emerald-400' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={onHome}
            aria-label="Home"
            title="Start Page"
            className="flex items-center justify-center w-8 h-8 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        {/* Omnibox */}
        <form onSubmit={handleSubmit} className="flex-1 min-w-0">
          <div
            className={`flex items-center gap-2 h-9 px-3 rounded-lg border transition-colors ${
              isFocused
                ? 'bg-white dark:bg-[#0B0F17] border-emerald-500/80 ring-2 ring-emerald-500/20'
                : 'bg-slate-100/90 dark:bg-[#0B0F17]/90 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            {activeTab.kind === 'onion' ? (
              <Shield className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            ) : activeTab.kind === 'web' ? (
              <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}

            <input
              type="text"
              value={addressInput}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Search privately or enter any URL or .onion address"
              aria-label="Address bar"
              className="flex-1 min-w-0 bg-transparent text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
            />

            {activeTab.kind === 'web' && (
              <button
                type="button"
                onClick={onToggleBookmark}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this page'}
                title={isBookmarked ? 'Remove bookmark' : 'Bookmark this page'}
                className={`p-1 rounded transition-colors shrink-0 ${
                  isBookmarked
                    ? 'text-amber-500 hover:text-amber-600'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Star className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
        </form>

        {/* Relay & Privacy Drawer Toggle */}
        <button
          type="button"
          onClick={onToggleDrawer}
          aria-expanded={drawerOpen}
          className={`flex items-center gap-2 h-9 px-3.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
            drawerOpen
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500/60'
          }`}
        >
          <ShieldCheck
            className={`w-4 h-4 shrink-0 ${
              drawerOpen ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'
            }`}
          />
          <span>{blockTrackers ? 'Relay & Shield' : 'Relay Active'}</span>
        </button>
      </div>

      {/* Row 3: Clean Bookmarks Bar */}
      <div className="flex items-center gap-1 px-3 py-1.5 bg-slate-50/80 dark:bg-[#101520] border-t border-slate-200/80 dark:border-slate-800/80 overflow-x-auto">
        <span className="flex items-center gap-1 text-[11px] font-medium text-slate-400 dark:text-slate-500 pr-2 shrink-0">
          <Bookmark className="w-3 h-3" />
          Bookmarks
        </span>
        {bookmarks.length === 0 ? (
          <span className="text-xs text-slate-400 dark:text-slate-500">
            No bookmarks saved yet
          </span>
        ) : (
          bookmarks.map((bm) => (
            <div
              key={bm.id}
              className="group flex items-center gap-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <button
                type="button"
                onClick={() => onNavigate(bm.url)}
                className="px-2 py-0.5 text-xs text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white whitespace-nowrap"
              >
                {bm.title}
              </button>
              <button
                type="button"
                onClick={() => onRemoveBookmark(bm.id)}
                aria-label={`Remove ${bm.title} bookmark`}
                className="opacity-0 group-hover:opacity-100 pr-1.5 text-slate-400 hover:text-rose-500 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))
        )}
      </div>
    </header>
  );
}
