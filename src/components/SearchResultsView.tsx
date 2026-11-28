import React from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Film,
  Image,
  MapPin,
  Newspaper,
  Search,
  Shield,
  ShoppingBag,
  Video,
} from 'lucide-react';
import { ONION_DIRECTORY } from '../data/onionDirectory';
import type { BrowserTab } from '../types/browser';

interface SearchResultsViewProps {
  tab: BrowserTab;
  onNavigate: (url: string) => void;
  onOpenInNewTab: (url: string) => void;
}

const SEARCH_MODULES = [
  {
    label: 'All',
    icon: Search,
    makeUrl: (_query: string) => null,
    description: 'Private web results from Veil search',
  },
  {
    label: 'Images',
    icon: Image,
    makeUrl: (query: string) => `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(query)}`,
    description: 'Image results via Google Images',
  },
  {
    label: 'Videos',
    icon: Video,
    makeUrl: (query: string) => `https://www.google.com/search?tbm=vid&q=${encodeURIComponent(query)}`,
    description: 'Video results via Google Videos',
  },
  {
    label: 'Short videos',
    icon: Film,
    makeUrl: (query: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${query} shorts`)}`,
    description: 'Short-form video search on YouTube',
  },
  {
    label: 'Maps',
    icon: MapPin,
    makeUrl: (query: string) => `https://www.openstreetmap.org/search?query=${encodeURIComponent(query)}`,
    description: 'Places and map search via OpenStreetMap',
  },
  {
    label: 'News',
    icon: Newspaper,
    makeUrl: (query: string) => `https://news.google.com/search?q=${encodeURIComponent(query)}`,
    description: 'News search via Google News',
  },
  {
    label: 'Shopping',
    icon: ShoppingBag,
    makeUrl: (query: string) => `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(query)}`,
    description: 'Product results via Google Shopping',
  },
  {
    label: 'Books',
    icon: BookOpen,
    makeUrl: (query: string) => `https://openlibrary.org/search?q=${encodeURIComponent(query)}`,
    description: 'Book search via Open Library',
  },
];

interface SearchModuleNavigationProps {
  query: string;
  onNavigate: (url: string) => void;
}

function SearchModuleNavigation({ query, onNavigate }: SearchModuleNavigationProps) {
  return (
    <nav aria-label="Search categories" className="space-y-2">
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800">
        {SEARCH_MODULES.map(({ label, icon: Icon, makeUrl }) => (
          <button
            key={label}
            type="button"
            aria-current={label === 'All' ? 'page' : undefined}
            title={label === 'All' ? 'Show all private web results' : `Search ${label.toLowerCase()} for ${query}`}
            onClick={() => {
              const url = makeUrl(query);
              if (url) onNavigate(url);
            }}
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
              label === 'All'
                ? 'border-emerald-500 text-emerald-700 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Choose a category to search a public provider. Pages continue through Veil&apos;s privacy relay; availability and provider privacy policies vary.
      </p>
    </nav>
  );
}

export function SearchResultsView({
  tab,
  onNavigate,
  onOpenInNewTab,
}: SearchResultsViewProps) {
  const queryText = tab.searchData?.query || (() => {
    try {
      return new URLSearchParams(tab.url.split('?')[1] || '').get('q') || tab.url;
    } catch {
      return tab.url;
    }
  })();

  const matchingDirectory = ONION_DIRECTORY.filter((entry) => {
    const q = queryText.toLowerCase();
    return (
      entry.name.toLowerCase().includes(q) ||
      entry.category.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q)
    );
  });

  if (tab.loading) {
    return (
      <div className="h-full overflow-y-auto bg-white dark:bg-[#0B0F17] p-8">
        <div className="max-w-3xl mx-auto space-y-6 animate-pulse">
          <div className="h-4 w-56 bg-slate-200 dark:bg-slate-800 rounded" />
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="space-y-2 py-2">
              <div className="h-3 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-5 w-2/3 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-5xl space-y-6 px-6 py-8 sm:px-8">
        <SearchModuleNavigation query={queryText} onNavigate={onNavigate} />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                  Private results for &ldquo;{queryText}&rdquo;
                </h1>
                <p className="mt-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {tab.searchData?.results.length ?? 0} results via Veil Relay
                  {tab.searchData ? ` · ${tab.searchData.elapsedMs} ms` : ''}
                  {' · '}Zero search cookies sent
                </p>
              </div>
            </div>

            {tab.error ? (
              <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
                {tab.error}
              </div>
            ) : !tab.searchData || tab.searchData.results.length === 0 ? (
              <div className="space-y-3 py-10">
                <div className="flex items-center gap-2 text-slate-500">
                  <Search className="h-4 w-4" />
                  <p className="text-sm">No public web results were returned for this query.</p>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Try broader terms, or enter a direct <code className="font-mono">https://</code> URL in the address bar above.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                {tab.searchData.results.map((item, idx) => (
                  <article key={`${item.url}-${idx}`} className="space-y-1.5 py-5 first:pt-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate font-mono">
                        {item.displayHost}<span aria-hidden="true"> · </span>{item.source}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenInNewTab(item.url)}
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap hover:text-emerald-600 dark:hover:text-emerald-400"
                      >
                        <span>New Tab</span><ArrowUpRight className="h-3 w-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.url)}
                      className="block text-left font-display text-base font-semibold leading-snug text-emerald-700 hover:underline dark:text-emerald-400"
                    >
                      {item.title}
                    </button>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.snippet}</p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <aside className="space-y-4 lg:col-span-4">
            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-[#111722]">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="font-display text-sm font-semibold">Verified Directory Matches</h2>
              </div>
              {matchingDirectory.length === 0 ? (
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  No direct matches in the curated public onion directory for &ldquo;{queryText}&rdquo;. Browse all verified privacy services from the Start Page.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {matchingDirectory.map((entry) => (
                    <div key={entry.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{entry.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{entry.category}</p>
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{entry.description}</p>
                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => onNavigate(entry.clearnetUrl)}
                          className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                        >Open Mirror</button>
                        {entry.onionUrl.includes('.onion') && (
                          <button
                            type="button"
                            onClick={() => onNavigate(entry.onionUrl)}
                            className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                          >Inspect .onion</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
