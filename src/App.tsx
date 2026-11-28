import React, { useState, useEffect, useCallback } from 'react';
import { BrowserChrome } from './components/BrowserChrome';
import { StartPage } from './components/StartPage';
import { WebPageView } from './components/WebPageView';
import { SearchResultsView } from './components/SearchResultsView';
import { OnionRouteView } from './components/OnionRouteView';
import { PrivacyDrawer } from './components/PrivacyDrawer';
import { DEFAULT_BOOKMARKS } from './data/onionDirectory';
import type {
  BrowserTab,
  BookmarkItem,
  FetchedPageData,
  NetworkStatusData,
  PageViewMode,
  PrivacySettings,
  SearchResponseData,
  SessionMetrics,
} from './types/browser';

function createHomeTab(): BrowserTab {
  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: 'New Tab',
    url: 'veil://home',
    kind: 'home',
    history: ['veil://home'],
    historyIndex: 0,
    loading: false,
    error: null,
    pageData: null,
    searchData: null,
    viewMode: 'reader',
  };
}

function classifyNavigationInput(rawInput: string): {
  kind: 'home' | 'web' | 'search' | 'onion';
  normalizedUrl: string;
  query?: string;
} {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed === 'veil://home') {
    return { kind: 'home', normalizedUrl: 'veil://home' };
  }

  // Explicitly prevent unsafe URL schemes from ever being treated as navigable URLs
  if (/^(javascript|vbscript|data|file|blob):/i.test(trimmed)) {
    return { kind: 'home', normalizedUrl: 'veil://home' };
  }

  if (trimmed.startsWith('veil://search?q=')) {
    const encoded = trimmed.slice('veil://search?q='.length);
    let q = encoded;
    try {
      q = decodeURIComponent(encoded);
    } catch {
      q = encoded;
    }
    return { kind: 'search', normalizedUrl: trimmed, query: q };
  }

  // Check if input looks like an .onion address
  if (/^https?:\/\/[^\s]+\.onion(\/.*)?$/i.test(trimmed)) {
    return { kind: 'onion', normalizedUrl: trimmed };
  }
  if (/^[a-z2-7]{16,56}\.onion(\/.*)?$/i.test(trimmed) || /^[a-z0-9.-]+\.onion(\/.*)?$/i.test(trimmed)) {
    return { kind: 'onion', normalizedUrl: `http://${trimmed}` };
  }

  // Explicit http:// or https:// URL
  if (/^https?:\/\//i.test(trimmed)) {
    return { kind: 'web', normalizedUrl: trimmed };
  }

  // Domain-like string without spaces (e.g., eff.org or en.wikipedia.org/wiki/Tor)
  if (!/\s/.test(trimmed) && /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed)) {
    return { kind: 'web', normalizedUrl: `https://${trimmed}` };
  }

  // Otherwise treat as a private web search query
  return {
    kind: 'search',
    normalizedUrl: `veil://search?q=${encodeURIComponent(trimmed)}`,
    query: trimmed,
  };
}

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [tabs, setTabs] = useState<BrowserTab[]>(() => [createHomeTab()]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(DEFAULT_BOOKMARKS);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [networkStatus, setNetworkStatus] = useState<NetworkStatusData | null>(null);
  const [checkingNetwork, setCheckingNetwork] = useState(false);

  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>({
    relayEnabled: true,
    blockTrackers: true,
    headerProfile: 'standard',
    clearOnCloseNote: true,
  });

  const [sessionMetrics, setSessionMetrics] = useState<SessionMetrics>({
    pagesRelayed: 0,
    scriptsStripped: 0,
    trackersBlocked: 0,
    cookiesDropped: 0,
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const fetchNetworkStatus = useCallback(async () => {
    setCheckingNetwork(true);
    try {
      const res = await fetch('/api/network-status');
      if (res.ok) {
        const data = (await res.json()) as NetworkStatusData;
        setNetworkStatus(data);
      }
    } catch {
      // keep existing status
    } finally {
      setCheckingNetwork(false);
    }
  }, []);

  useEffect(() => {
    fetchNetworkStatus();
  }, [fetchNetworkStatus]);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const updateTabById = useCallback(
    (tabId: string, updater: (tab: BrowserTab) => BrowserTab) => {
      setTabs((prev) => prev.map((t) => (t.id === tabId ? updater(t) : t)));
    },
    []
  );

  const executeNavigation = useCallback(
    async (
      tabId: string,
      rawInput: string,
      pushHistory: boolean,
      settingsOverride?: PrivacySettings
    ) => {
      const activeSettings = settingsOverride || privacySettings;
      const target = classifyNavigationInput(rawInput);

      if (target.kind === 'home') {
        updateTabById(tabId, (tab) => {
          const nextHistory = pushHistory
            ? [...tab.history.slice(0, tab.historyIndex + 1), 'veil://home']
            : tab.history;
          return {
            ...tab,
            title: 'New Tab',
            url: 'veil://home',
            kind: 'home',
            history: nextHistory,
            historyIndex: pushHistory ? nextHistory.length - 1 : tab.historyIndex,
            loading: false,
            error: null,
            pageData: null,
            searchData: null,
          };
        });
        return;
      }

      if (target.kind === 'onion') {
        const displayHost = target.normalizedUrl.replace(/^https?:\/\//, '').split('/')[0];
        updateTabById(tabId, (tab) => {
          const nextHistory = pushHistory
            ? [...tab.history.slice(0, tab.historyIndex + 1), target.normalizedUrl]
            : tab.history;
          return {
            ...tab,
            title: displayHost,
            url: target.normalizedUrl,
            kind: 'onion',
            history: nextHistory,
            historyIndex: pushHistory ? nextHistory.length - 1 : tab.historyIndex,
            loading: false,
            error: null,
            pageData: null,
            searchData: null,
          };
        });
        return;
      }

      if (target.kind === 'search') {
        const searchQuery = target.query || '';
        updateTabById(tabId, (tab) => {
          const nextHistory = pushHistory
            ? [...tab.history.slice(0, tab.historyIndex + 1), target.normalizedUrl]
            : tab.history;
          return {
            ...tab,
            title: `Search: ${searchQuery}`,
            url: target.normalizedUrl,
            kind: 'search',
            history: nextHistory,
            historyIndex: pushHistory ? nextHistory.length - 1 : tab.historyIndex,
            loading: true,
            error: null,
            pageData: null,
          };
        });

        try {
          const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
          const payload = (await res.json()) as SearchResponseData & { error?: string };
          if (!res.ok) {
            throw new Error(payload.error || 'Private search request failed.');
          }
          updateTabById(tabId, (tab) => ({
            ...tab,
            loading: false,
            error: null,
            searchData: payload,
          }));
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Search failed.';
          updateTabById(tabId, (tab) => ({
            ...tab,
            loading: false,
            error: message,
            searchData: null,
          }));
        }
        return;
      }

      // Standard web page routed through Veil Express Relay
      let hostLabel = target.normalizedUrl;
      try {
        hostLabel = new URL(target.normalizedUrl).hostname.replace(/^www\./, '');
      } catch {
        // keep raw
      }

      updateTabById(tabId, (tab) => {
        const nextHistory = pushHistory
          ? [...tab.history.slice(0, tab.historyIndex + 1), target.normalizedUrl]
          : tab.history;
        return {
          ...tab,
          title: hostLabel,
          url: target.normalizedUrl,
          kind: 'web',
          history: nextHistory,
          historyIndex: pushHistory ? nextHistory.length - 1 : tab.historyIndex,
          loading: true,
          error: null,
          searchData: null,
        };
      });

      try {
        const params = new URLSearchParams({
          url: target.normalizedUrl,
          profile: activeSettings.headerProfile,
          blockTrackers: String(activeSettings.blockTrackers),
        });
        const res = await fetch(`/api/fetch?${params.toString()}`);
        const payload = (await res.json()) as FetchedPageData & {
          error?: string;
          code?: string;
        };

        if (!res.ok) {
          if (payload.code === 'ONION_REQUIRES_TOR') {
            updateTabById(tabId, (tab) => ({
              ...tab,
              kind: 'onion',
              loading: false,
              error: null,
            }));
            return;
          }
          throw new Error(payload.error || `Relay returned HTTP ${res.status}`);
        }

        setSessionMetrics((prev) => ({
          pagesRelayed: prev.pagesRelayed + 1,
          scriptsStripped: prev.scriptsStripped + payload.scriptsStrippedCount,
          trackersBlocked: prev.trackersBlocked + payload.trackersBlocked.length,
          cookiesDropped: prev.cookiesDropped + payload.cookiesDroppedCount,
        }));

        updateTabById(tabId, (tab) => ({
          ...tab,
          title: payload.reader.title || hostLabel,
          url: payload.finalUrl || target.normalizedUrl,
          loading: false,
          error: null,
          pageData: payload,
        }));
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to fetch page through relay.';
        updateTabById(tabId, (tab) => ({
          ...tab,
          loading: false,
          error: message,
          pageData: null,
        }));
      }
    },
    [privacySettings, updateTabById]
  );

  const handleNavigate = (input: string) => {
    executeNavigation(activeTab.id, input, true);
  };

  const handleOpenInNewTab = (input: string) => {
    const newTab = createHomeTab();
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
    executeNavigation(newTab.id, input, true);
  };

  const handleNewTab = () => {
    const newTab = createHomeTab();
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
  };

  const handleCloseTab = (tabId: string) => {
    setTabs((prev) => {
      if (prev.length <= 1) return prev;
      const idx = prev.findIndex((t) => t.id === tabId);
      const nextTabs = prev.filter((t) => t.id !== tabId);
      if (tabId === activeTabId) {
        const nextActive = nextTabs[Math.max(0, idx - 1)] || nextTabs[0];
        setActiveTabId(nextActive.id);
      }
      return nextTabs;
    });
  };

  const handleBack = () => {
    if (activeTab.historyIndex <= 0) return;
    const nextIndex = activeTab.historyIndex - 1;
    const targetUrl = activeTab.history[nextIndex];
    updateTabById(activeTab.id, (t) => ({ ...t, historyIndex: nextIndex }));
    executeNavigation(activeTab.id, targetUrl, false);
  };

  const handleForward = () => {
    if (activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIndex = activeTab.historyIndex + 1;
    const targetUrl = activeTab.history[nextIndex];
    updateTabById(activeTab.id, (t) => ({ ...t, historyIndex: nextIndex }));
    executeNavigation(activeTab.id, targetUrl, false);
  };

  const handleReload = () => {
    executeNavigation(activeTab.id, activeTab.url, false);
  };

  const handleHome = () => {
    executeNavigation(activeTab.id, 'veil://home', true);
  };

  const handleToggleBookmark = () => {
    if (activeTab.kind !== 'web') return;
    const exists = bookmarks.find((b) => b.url === activeTab.url);
    if (exists) {
      setBookmarks((prev) => prev.filter((b) => b.id !== exists.id));
    } else {
      setBookmarks((prev) => [
        ...prev,
        {
          id: `bm-${Date.now()}`,
          title: activeTab.title.slice(0, 28),
          url: activeTab.url,
        },
      ]);
    }
  };

  const handleRemoveBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleChangeViewMode = (mode: PageViewMode) => {
    updateTabById(activeTab.id, (t) => ({ ...t, viewMode: mode }));
  };

  const handleUpdatePrivacySettings = (partial: Partial<PrivacySettings>) => {
    const nextSettings = { ...privacySettings, ...partial };
    setPrivacySettings(nextSettings);
    if (activeTab.kind === 'web') {
      executeNavigation(activeTab.id, activeTab.url, false, nextSettings);
    }
  };

  const handleWipeSession = () => {
    const freshTab = createHomeTab();
    setTabs([freshTab]);
    setActiveTabId(freshTab.id);
    setSessionMetrics({
      pagesRelayed: 0,
      scriptsStripped: 0,
      trackersBlocked: 0,
      cookiesDropped: 0,
    });
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      <BrowserChrome
        tabs={tabs}
        activeTabId={activeTab.id}
        activeTab={activeTab}
        bookmarks={bookmarks}
        darkMode={darkMode}
        drawerOpen={drawerOpen}
        blockTrackers={privacySettings.blockTrackers}
        onSelectTab={setActiveTabId}
        onNewTab={handleNewTab}
        onCloseTab={handleCloseTab}
        onNavigate={handleNavigate}
        onBack={handleBack}
        onForward={handleForward}
        onReload={handleReload}
        onHome={handleHome}
        onToggleBookmark={handleToggleBookmark}
        onRemoveBookmark={handleRemoveBookmark}
        onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onWipeSession={handleWipeSession}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden">
        <main className="flex-1 min-w-0 h-full overflow-hidden">
          {activeTab.kind === 'home' && (
            <StartPage
              networkStatus={networkStatus}
              onNavigate={handleNavigate}
              onOpenInNewTab={handleOpenInNewTab}
            />
          )}

          {activeTab.kind === 'web' && (
            <WebPageView
              tab={activeTab}
              onChangeViewMode={handleChangeViewMode}
              onNavigate={handleNavigate}
              onOpenInNewTab={handleOpenInNewTab}
              onReload={handleReload}
              onHome={handleHome}
            />
          )}

          {activeTab.kind === 'search' && (
            <SearchResultsView
              tab={activeTab}
              onNavigate={handleNavigate}
              onOpenInNewTab={handleOpenInNewTab}
            />
          )}

          {activeTab.kind === 'onion' && (
            <OnionRouteView
              onionUrl={activeTab.url}
              networkStatus={networkStatus}
              checkingNetwork={checkingNetwork}
              onRefreshNetwork={fetchNetworkStatus}
              onNavigate={handleNavigate}
              onHome={handleHome}
            />
          )}
        </main>

        <PrivacyDrawer
          open={drawerOpen}
          settings={privacySettings}
          metrics={sessionMetrics}
          networkStatus={networkStatus}
          checkingNetwork={checkingNetwork}
          onClose={() => setDrawerOpen(false)}
          onUpdateSettings={handleUpdatePrivacySettings}
          onRefreshNetwork={fetchNetworkStatus}
          onWipeSession={handleWipeSession}
          onNavigate={handleNavigate}
        />
      </div>
    </div>
  );
}
