import React, { useState } from 'react';
import {
  Shield,
  ArrowRight,
  Copy,
  Check,
  Terminal,
  RefreshCw,
  Home,
} from 'lucide-react';
import { findMatchingOnionEntry } from '../data/onionDirectory';
import type { NetworkStatusData } from '../types/browser';

interface OnionRouteViewProps {
  onionUrl: string;
  networkStatus: NetworkStatusData | null;
  checkingNetwork: boolean;
  onRefreshNetwork: () => void;
  onNavigate: (url: string) => void;
  onHome: () => void;
}

export function OnionRouteView({
  onionUrl,
  networkStatus,
  checkingNetwork,
  onRefreshNetwork,
  onNavigate,
  onHome,
}: OnionRouteViewProps) {
  const [copiedCmd, setCopiedCmd] = useState(false);
  const matchedEntry = findMatchingOnionEntry(onionUrl);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText('brew install tor && tor');
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      <div className="max-w-3xl mx-auto px-6 sm:px-8 py-12 space-y-8">
        {/* Header */}
        <section className="space-y-3">
          <div className="inline-flex items-center gap-2 text-amber-600 dark:text-amber-400 text-xs font-medium">
            <Shield className="w-4 h-4" />
            <span>Tor v3 Hidden Service Address</span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            Direct .onion routing requires a local Tor circuit
          </h1>

          <p className="text-xs font-mono p-3 rounded-lg bg-slate-100 dark:bg-[#141A26] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 break-all">
            {onionUrl}
          </p>
        </section>

        {/* Verified Clearnet Mirror Offer if Known Public Organization */}
        {matchedEntry && (
          <section className="p-5 rounded-xl bg-emerald-500/8 border border-emerald-500/30 space-y-3">
            <div className="space-y-1">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Verified Public Organization Match
              </p>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {matchedEntry.name}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {matchedEntry.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate(matchedEntry.clearnetUrl)}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors"
              >
                Open Clearnet Mirror via Veil Relay
              </button>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {matchedEntry.clearnetUrl}
              </span>
            </div>
          </section>
        )}

        {/* 3-Hop Onion Circuit Architecture */}
        <section className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold">
              Why .onion addresses do not resolve over standard DNS
            </h2>
            <button
              type="button"
              onClick={onRefreshNetwork}
              disabled={checkingNetwork}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${checkingNetwork ? 'animate-spin' : ''}`}
              />
              <span>Recheck Tor Port</span>
            </button>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Unlike standard websites, <code className="font-mono text-xs">.onion</code> domains are self-authenticating public keys resolved exclusively inside the encrypted 3-hop Tor overlay network. Web applications running in a standard browser tab cannot open raw Tor circuits without a local Tor SOCKS5 daemon.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
            {[
              { step: '01', name: 'Local Client', note: 'SOCKS5 127.0.0.1:9050' },
              { step: '02', name: 'Guard Relay', note: 'First encrypted hop' },
              { step: '03', name: 'Middle Relay', note: 'Separates source & dest' },
              { step: '04', name: 'Rendezvous', note: 'End-to-end .onion circuit' },
            ].map((hop, idx) => (
              <div
                key={hop.step}
                className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#111722] border border-slate-200 dark:border-slate-800 space-y-1"
              >
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span>{hop.step}</span>
                  {idx < 3 && <ArrowRight className="w-3 h-3 hidden sm:inline" />}
                </div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  {hop.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {hop.note}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Free Local Tor Setup Guide */}
        <section className="p-5 rounded-xl bg-slate-50 dark:bg-[#111722] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-slate-500" />
              <h3 className="font-display text-sm font-semibold">
                Free Direct .onion Access Options
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-500">
              Host probe:{' '}
              {networkStatus?.torDaemonReachable
                ? `Active on :${networkStatus.torPort}`
                : 'No local daemon detected'}
            </span>
          </div>

          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <p>
              1. <strong>Official Tor Browser (Recommended, 100% Free)</strong>: Provides full cryptographic onion routing, anti-fingerprinting, and direct <code className="font-mono text-xs">.onion</code> resolution out of the box.
            </p>
            <p>
              2. <strong>Local Tor Daemon when self-hosting</strong>: Start a local Tor SOCKS5 proxy on port <code className="font-mono text-xs">9050</code> alongside a free WireGuard VPN client.
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-white dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 font-mono text-xs">
            <code className="text-slate-800 dark:text-slate-200">
              brew install tor &amp;&amp; tor
            </code>
            <button
              type="button"
              onClick={handleCopyCommand}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {copiedCmd ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('https://www.torproject.org/download/')}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 rounded-lg transition-colors"
            >
              Browse torproject.org/download
            </button>
            <button
              type="button"
              onClick={onHome}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Return to Start Page</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
