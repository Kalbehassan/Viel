import React, { useState } from 'react';
import {
  Search,
  Copy,
  Check,
  ArrowUpRight,
  ShieldCheck,
  Layers,
  Terminal,
  Lock,
} from 'lucide-react';
import { ONION_DIRECTORY } from '../data/onionDirectory';
import type { OnionDirectoryEntry, NetworkStatusData } from '../types/browser';

interface StartPageProps {
  networkStatus: NetworkStatusData | null;
  onNavigate: (input: string) => void;
  onOpenInNewTab: (input: string) => void;
}

const CATEGORIES: Array<'All' | OnionDirectoryEntry['category']> = [
  'All',
  'Search & Indexes',
  'Journalism',
  'Privacy & Security',
  'Knowledge & Archives',
];

export function StartPage({
  networkStatus,
  onNavigate,
  onOpenInNewTab,
}: StartPageProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | OnionDirectoryEntry['category']
  >('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredDirectory =
    selectedCategory === 'All'
      ? ONION_DIRECTORY
      : ONION_DIRECTORY.filter((item) => item.category === selectedCategory);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onNavigate(query.trim());
  };

  const handleCopyOnion = async (entry: OnionDirectoryEntry) => {
    try {
      await navigator.clipboard.writeText(entry.onionUrl);
      setCopiedId(entry.id);
      setTimeout(() => setCopiedId((prev) => (prev === entry.id ? null : prev)), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      <div className="max-w-5xl mx-auto px-6 sm:px-8 py-12 sm:py-16 space-y-14">
        {/* Hero Search Focal Anchor */}
        <section className="max-w-2xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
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
          </div>

          <div className="space-y-2.5">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
              Browse privately through a free server relay
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
              Every search and web page is fetched through Veil&apos;s server-side relay with third-party cookies, referrer headers, scripts, and known trackers stripped before rendering.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="pt-2">
            <div className="flex items-center gap-2 p-1.5 rounded-xl bg-slate-100 dark:bg-[#141A26] border border-slate-200 dark:border-slate-800 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all">
              <Search className="w-4 h-4 text-slate-400 ml-3 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search DuckDuckGo & Wikipedia, or enter https:// or .onion address"
                aria-label="Private search or URL"
                className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Browse
              </button>
            </div>
          </form>

          {/* Quick transparent capability summary as quiet unboxed metadata */}
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>Server Relay Active</span>
            <span aria-hidden="true">·</span>
            <span>Scripts &amp; Trackers Stripped</span>
            <span aria-hidden="true">·</span>
            <span>Zero Cookies Stored</span>
            <span aria-hidden="true">·</span>
            <span>
              Local Tor Daemon:{' '}
              {networkStatus?.torDaemonReachable
                ? `Detected on port ${networkStatus.torPort}`
                : 'Not detected on host'}
            </span>
          </div>
        </section>

        {/* Verified Public Onion & Privacy Directory */}
        <section className="space-y-6 pt-4 border-t border-slate-200 dark:border-slate-800/80">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
                Verified Public Onion &amp; Privacy Directory
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Public organizations operating official Tor v3 hidden services alongside clearnet mirrors you can browse immediately through Veil Relay.
              </p>
            </div>

            {/* Interactive Category Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#141A26] rounded-lg overflow-x-auto shrink-0">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === category
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Clean Hairline Grid of Verified Services */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDirectory.map((entry) => {
              const isOnion = entry.onionUrl.includes('.onion');
              return (
                <article
                  key={entry.id}
                  className="flex flex-col justify-between p-5 rounded-xl bg-slate-50/70 dark:bg-[#111722] border border-slate-200/90 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                        {entry.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onOpenInNewTab(entry.clearnetUrl)}
                        title={`Open ${entry.name} in new tab`}
                        aria-label={`Open ${entry.name} in new tab`}
                        className="p-1 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors shrink-0"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {entry.category}
                      <span aria-hidden="true"> · </span>
                      {entry.verifiedBy}
                    </p>

                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {entry.description}
                    </p>

                    {isOnion && (
                      <div className="pt-1">
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                          {entry.onionUrl.replace(/^https?:\/\//, '')}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-4 mt-4 border-t border-slate-200/80 dark:border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => onNavigate(entry.clearnetUrl)}
                      className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 rounded-md transition-colors whitespace-nowrap"
                    >
                      Open Mirror
                    </button>

                    {isOnion ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onNavigate(entry.onionUrl)}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                        >
                          Inspect .onion
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyOnion(entry)}
                          title="Copy .onion address"
                          aria-label={`Copy ${entry.name} onion address`}
                          className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-md hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
                        >
                          {copiedId === entry.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenInNewTab(entry.clearnetUrl)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                      >
                        New Tab
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Honest Architecture Breakdown: Web Relay vs OS VPN & Live Tor Daemon */}
        <section className="space-y-5 pt-4 border-t border-slate-200 dark:border-slate-800/80">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              How Free Privacy Routing Works in Veil
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Clear separation between what runs inside this web browser right now and what requires native local software for full OS-level VPN or live Tor hidden-service routing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>1. Built-in Server Relay</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Active automatically at zero cost. Your requests are fetched by Veil&apos;s backend server instead of your device, stripping cookies, Referer headers, scripts, and known trackers.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>2. Full Device VPN Tunnel</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Web apps cannot modify your operating system&apos;s network interface. For encrypted OS-wide tunneling, pair Veil with a free WireGuard client or audited free-tier VPN such as Proton VPN Free.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>3. Live .onion Hidden Services</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Direct <code className="text-xs font-mono">.onion</code> resolution requires a 3-hop Tor circuit (<code className="text-xs font-mono">127.0.0.1:9050</code>). Browse clearnet mirrors immediately here, or use the official free Tor Browser for direct onion circuits.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-[#111722] border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2.5">
              <Terminal className="w-4 h-4 text-slate-500 shrink-0" />
              <span>
                Self-hosting Veil with local Tor? Run <code className="font-mono text-slate-800 dark:text-slate-200">tor</code> locally on SOCKS5 port <code className="font-mono text-slate-800 dark:text-slate-200">9050</code> or download the official Tor Browser directly from torproject.org.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('https://www.torproject.org/')}
              className="text-emerald-700 dark:text-emerald-400 hover:underline font-medium whitespace-nowrap shrink-0 text-left sm:text-right"
            >
              Open torproject.org
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
