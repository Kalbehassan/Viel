import React, { useState } from 'react';
import {
  BookOpen,
  Layout,
  Link2,
  ShieldAlert,
  ArrowUpRight,
  RotateCw,
  Home,
  Search,
  Lock,
} from 'lucide-react';
import type { BrowserTab, PageViewMode } from '../types/browser';

interface WebPageViewProps {
  tab: BrowserTab;
  onChangeViewMode: (mode: PageViewMode) => void;
  onNavigate: (url: string) => void;
  onOpenInNewTab: (url: string) => void;
  onReload: () => void;
  onHome: () => void;
}

export function WebPageView({
  tab,
  onChangeViewMode,
  onNavigate,
  onOpenInNewTab,
  onReload,
  onHome,
}: WebPageViewProps) {
  const [linkFilter, setLinkFilter] = useState('');

  if (tab.loading) {
    return (
      <div className="h-full overflow-y-auto bg-white dark:bg-[#0B0F17] p-8">
        <div className="max-w-3xl mx-auto space-y-6 animate-pulse">
          <div className="h-3 w-40 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-8 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-4 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="space-y-3 pt-6">
            <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-4 w-11/12 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
          <div className="space-y-3 pt-4">
            <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-4 w-4/5 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (tab.error || !tab.pageData) {
    return (
      <div className="h-full flex items-center justify-center bg-white dark:bg-[#0B0F17] p-6">
        <div className="max-w-md w-full p-6 rounded-xl bg-slate-50 dark:bg-[#111722] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <h2 className="font-display text-base font-semibold">
              Unable to load page through relay
            </h2>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {tab.error || 'The destination server did not return a readable response.'}
          </p>

          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 break-all">
            {tab.url}
          </p>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onReload}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={onHome}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/80 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Start Page</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { pageData, viewMode } = tab;
  const filteredLinks = linkFilter.trim()
    ? pageData.links.filter(
        (l) =>
          l.text.toLowerCase().includes(linkFilter.toLowerCase()) ||
          l.href.toLowerCase().includes(linkFilter.toLowerCase())
      )
    : pageData.links;

  return (
    <div className="h-full flex flex-col bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      {/* Page Sub-Toolbar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-slate-50 dark:bg-[#101520] border-b border-slate-200 dark:border-slate-800">
        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 dark:bg-[#171E2C] rounded-lg">
          <button
            type="button"
            onClick={() => onChangeViewMode('reader')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'reader'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Reader View</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode('sandbox')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'sandbox'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Layout className="w-3.5 h-3.5" />
            <span>Sandboxed Preview</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode('links')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'links'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span className="tabular-nums">Links ({pageData.links.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode('headers')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'headers'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Headers &amp; Security</span>
          </button>
        </div>

        {/* Unboxed Real Page Protection Metrics */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          <span
            className={
              pageData.statusCode >= 200 && pageData.statusCode < 400
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-amber-600 dark:text-amber-400'
            }
          >
            HTTP {pageData.statusCode}
          </span>
          <span aria-hidden="true">·</span>
          <span>{pageData.elapsedMs} ms</span>
          <span aria-hidden="true">·</span>
          <span>{pageData.scriptsStrippedCount} scripts stripped</span>
          <span aria-hidden="true">·</span>
          <span>{pageData.trackersBlocked.length} trackers blocked</span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {viewMode === 'reader' && (
          <div className="h-full overflow-y-auto px-6 sm:px-8 py-10">
            <article className="max-w-3xl mx-auto space-y-6">
              <header className="space-y-3 pb-6 border-b border-slate-200 dark:border-slate-800">
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                  {pageData.reader.siteName}
                  <span aria-hidden="true"> · </span>
                  {pageData.finalUrl}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
                  {pageData.reader.title}
                </h1>
                {pageData.reader.description && (
                  <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pageData.reader.description}
                  </p>
                )}
              </header>

              {pageData.reader.blocks.length === 0 ? (
                <div className="py-8 space-y-3">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    This page relies heavily on dynamic layout or client-side rendering. Switch to Sandboxed Preview or browse its extracted links directly.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeViewMode('sandbox')}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition-colors"
                    >
                      Open Sandboxed Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeViewMode('links')}
                      className="px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors"
                    >
                      Inspect Page Links ({pageData.links.length})
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {pageData.reader.blocks.map((block, idx) => {
                    if (block.type === 'heading') {
                      const sizeClass =
                        block.level === 1
                          ? 'text-2xl mt-8'
                          : block.level === 2
                            ? 'text-xl mt-7'
                            : 'text-base mt-5';
                      return (
                        <h2
                          key={idx}
                          className={`font-display font-semibold text-slate-900 dark:text-white ${sizeClass}`}
                        >
                          {block.text}
                        </h2>
                      );
                    }

                    if (block.type === 'quote') {
                      return (
                        <blockquote
                          key={idx}
                          className="p-4 rounded-lg bg-slate-50 dark:bg-[#111722] border border-slate-200 dark:border-slate-800 text-sm italic text-slate-700 dark:text-slate-300 leading-relaxed"
                        >
                          {block.text}
                        </blockquote>
                      );
                    }

                    if (block.type === 'list') {
                      return (
                        <ul
                          key={idx}
                          className="list-disc pl-5 space-y-1.5 text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed"
                        >
                          {block.items.map((item, liIdx) => (
                            <li key={liIdx}>{item}</li>
                          ))}
                        </ul>
                      );
                    }

                    return (
                      <div key={idx} className="space-y-2">
                        <p className="text-[15.5px] text-slate-700 dark:text-slate-300 leading-[1.72]">
                          {block.text}
                        </p>
                        {block.links.length > 0 && (
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                            {block.links.map((lnk, lnkIdx) => (
                              <button
                                key={lnkIdx}
                                type="button"
                                onClick={() => onNavigate(lnk.href)}
                                className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline text-left"
                              >
                                <span className="truncate max-w-[260px]">
                                  {lnk.text}
                                </span>
                                <ArrowUpRight className="w-3 h-3 shrink-0" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Quick Navigation Footer for Top Page Links */}
              {pageData.links.length > 0 && (
                <section className="pt-8 mt-8 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Related Links on This Page
                    </h3>
                    <button
                      type="button"
                      onClick={() => onChangeViewMode('links')}
                      className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      View all {pageData.links.length} links
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {pageData.links.slice(0, 8).map((link, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => onNavigate(link.href)}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#111722] border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500/50 text-left transition-colors"
                      >
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                          {link.text}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400 shrink-0">
                          {link.host}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </article>
          </div>
        )}

        {viewMode === 'sandbox' && (
          <div className="h-full flex flex-col">
            <div className="shrink-0 px-4 py-1.5 bg-amber-500/10 border-b border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-3">
              <span>
                Zero-Leak Sandbox Mode: JavaScript, forms, cookies, and direct external image/font/CSS requests are blocked so your IP cannot leak to third-party servers.
              </span>
              <button
                type="button"
                onClick={() => onChangeViewMode('reader')}
                className="font-medium underline whitespace-nowrap shrink-0"
              >
                Switch to Reader
              </button>
            </div>
            {pageData.sanitizedHtml ? (
              <iframe
                title={`Sandboxed preview of ${pageData.reader.title}`}
                sandbox=""
                referrerPolicy="no-referrer"
                srcDoc={pageData.sanitizedHtml}
                className="flex-1 w-full bg-white border-0"
              />
            ) : (
              <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
                No HTML preview available for this content type ({pageData.contentType}).
              </div>
            )}
          </div>
        )}

        {viewMode === 'links' && (
          <div className="h-full overflow-y-auto px-6 sm:px-8 py-6">
            <div className="max-w-4xl mx-auto space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold">
                    Extracted Page Links
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    All links validated to http:// or https:// only. Click any row to follow through Veil Relay.
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={linkFilter}
                    onChange={(e) => setLinkFilter(e.target.value)}
                    placeholder="Filter links..."
                    aria-label="Filter extracted links"
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-[#141A26] border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {filteredLinks.length === 0 ? (
                <p className="text-sm text-slate-500 py-8">
                  No matching links found on this page.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                  {filteredLinks.map((link, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-4 py-2.5 hover:bg-slate-50 dark:hover:bg-[#111722] px-2 -mx-2 rounded transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onNavigate(link.href)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {link.text}
                        </p>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                          {link.href}
                        </p>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-slate-400 hidden sm:inline">
                          {link.isExternal ? 'External' : 'Same Host'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenInNewTab(link.href)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                        >
                          New Tab
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {viewMode === 'headers' && (
          <div className="h-full overflow-y-auto px-6 sm:px-8 py-6">
            <div className="max-w-4xl mx-auto space-y-8">
              <section className="space-y-3">
                <h2 className="font-display text-lg font-semibold">
                  Relay Privacy Report
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#111722] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500">HTTP Status</p>
                    <p className="text-base font-mono font-semibold tabular-nums mt-0.5">
                      {pageData.statusCode}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#111722] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500">Scripts Stripped</p>
                    <p className="text-base font-mono font-semibold tabular-nums mt-0.5">
                      {pageData.scriptsStrippedCount}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#111722] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500">Trackers Blocked</p>
                    <p className="text-base font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                      {pageData.trackersBlocked.length}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#111722] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500">Cookies Dropped</p>
                    <p className="text-base font-mono font-semibold tabular-nums mt-0.5">
                      {pageData.cookiesDroppedCount}
                    </p>
                  </div>
                </div>
              </section>

              {pageData.trackersBlocked.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="font-display text-sm font-semibold">
                    Blocked Tracker Signatures
                  </h3>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                    {pageData.trackersBlocked.map((tracker) => (
                      <div
                        key={tracker}
                        className="py-2 text-xs font-mono text-emerald-700 dark:text-emerald-400"
                      >
                        {tracker}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {pageData.redirectChain.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="font-display text-sm font-semibold">
                    Validated Redirect Chain
                  </h3>
                  <div className="space-y-1 text-xs font-mono text-slate-600 dark:text-slate-400">
                    {pageData.redirectChain.map((hop, idx) => (
                      <p key={idx} className="break-all">
                        {idx + 1}. {hop}
                      </p>
                    ))}
                  </div>
                </section>
              )}

              <section className="space-y-2.5">
                <h3 className="font-display text-sm font-semibold">
                  Destination Response Headers
                </h3>
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-[#111722] text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3 font-medium w-56">Header</th>
                        <th className="py-2.5 px-3 font-medium">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
                      {Object.entries(pageData.responseHeaders).length === 0 ? (
                        <tr>
                          <td colSpan={2} className="py-4 px-3 text-slate-500 font-sans">
                            No inspectable security headers returned by host.
                          </td>
                        </tr>
                      ) : (
                        Object.entries(pageData.responseHeaders).map(([key, val]) => (
                          <tr key={key}>
                            <td className="py-2 px-3 text-slate-700 dark:text-slate-300 align-top">
                              {key}
                            </td>
                            <td className="py-2 px-3 text-slate-600 dark:text-slate-400 break-all">
                              {val}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
