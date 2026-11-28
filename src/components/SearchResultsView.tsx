import React from 'react';
import { ArrowUpRight, Search, Shield } from 'lucide-react';
import { ONION_DIRECTORY } from '../data/onionDirectory';
import type { BrowserTab } from '../types/browser';

interface SearchResultsViewProps {
  tab: BrowserTab;
  onNavigate: (url: string) => void;
  onOpenInNewTab: (url: string) => void;
}

export function SearchResultsView({
  tab,
  onNavigate,
  onOpenInNewTab,
}: SearchResultsViewProps) {
  const queryText = tab.searchData?.query || tab.url.replace(/^veil:\/\/search\?q=/, '');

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
      <div className="max-w-5xl mx-auto px-6 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Private Search Results */}
        <div className="lg:col-span-8 space-y-6">
          <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                Private results for &ldquo;{queryText}&rdquo;
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {tab.searchData?.results.length ?? 0} results via Veil Relay
                {tab.searchData ? ` · ${tab.searchData.elapsedMs} ms` : ''}
                {' · '}Zero search cookies sent
              </p>
            </div>
          </div>

          {tab.error ? (
            <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/20 text-sm text-rose-700 dark:text-rose-300">
              {tab.error}
            </div>
          ) : !tab.searchData || tab.searchData.results.length === 0 ? (
            <div className="py-10 space-y-3">
              <div className="flex items-center gap-2 text-slate-500">
                <Search className="w-4 h-4" />
                <p className="text-sm">
                  No public web results were returned for this query.
                </p>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try broader terms, or enter a direct <code className="font-mono">https://</code> URL in the address bar above.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
              {tab.searchData.results.map((item, idx) => (
                <article key={idx} className="py-5 first:pt-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono truncate">
                      {item.displayHost}
                      <span aria-hidden="true"> · </span>
                      {item.source}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenInNewTab(item.url)}
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 whitespace-nowrap shrink-0"
                    >
                      <span>New Tab</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(item.url)}
                    className="block text-left font-display text-base font-semibold text-emerald-700 dark:text-emerald-400 hover:underline leading-snug"
                  >
                    {item.title}
                  </button>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.snippet}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar: Matching Verified Public Onion Directory Entries */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#111722] border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="font-display text-sm font-semibold">
                Verified Directory Matches
              </h2>
            </div>

            {matchingDirectory.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                No direct matches in the curated public onion directory for &ldquo;{queryText}&rdquo;. Browse all verified privacy services from the Start Page.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {matchingDirectory.map((entry) => (
                  <div key={entry.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {entry.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {entry.category}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {entry.description}
                    </p>
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => onNavigate(entry.clearnetUrl)}
                        className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                      >
                        Open Mirror
                      </button>
                      {entry.onionUrl.includes('.onion') && (
                        <button
                          type="button"
                          onClick={() => onNavigate(entry.onionUrl)}
                          className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                        >
                          Inspect .onion
                        </button>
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
  );
}
