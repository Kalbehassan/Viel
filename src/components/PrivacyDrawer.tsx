import React from 'react';
import {
  X,
  ShieldCheck,
  RefreshCw,
  Trash2,
  Server,
  Globe,
  Laptop,
  ArrowDown,
  Lock,
} from 'lucide-react';
import type {
  HeaderProfile,
  NetworkStatusData,
  PrivacySettings,
  SessionMetrics,
} from '../types/browser';

interface PrivacyDrawerProps {
  open: boolean;
  settings: PrivacySettings;
  metrics: SessionMetrics;
  networkStatus: NetworkStatusData | null;
  checkingNetwork: boolean;
  onClose: () => void;
  onUpdateSettings: (partial: Partial<PrivacySettings>) => void;
  onRefreshNetwork: () => void;
  onWipeSession: () => void;
  onNavigate: (url: string) => void;
}

const PROFILE_OPTIONS: Array<{
  id: HeaderProfile;
  label: string;
  detail: string;
}> = [
  {
    id: 'standard',
    label: 'Standard Privacy',
    detail: 'Firefox ESR fingerprint with DNT and Global Privacy Control.',
  },
  {
    id: 'strict',
    label: 'Strict Minimal',
    detail: 'Minimal Accept headers with Linux ESR User-Agent.',
  },
  {
    id: 'tor-headers',
    label: 'Tor-Browser Headers',
    detail: 'Matches Tor Browser standard English Accept-Language and ESR headers.',
  },
];

export function PrivacyDrawer({
  open,
  settings,
  metrics,
  networkStatus,
  checkingNetwork,
  onClose,
  onUpdateSettings,
  onRefreshNetwork,
  onWipeSession,
  onNavigate,
}: PrivacyDrawerProps) {
  if (!open) return null;

  return (
    <aside
      aria-label="Relay and privacy controls"
      className="w-80 sm:w-[340px] shrink-0 h-full overflow-y-auto bg-slate-50 dark:bg-[#101520] border-l border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="font-display text-sm font-semibold">
            Relay &amp; Privacy Controls
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close privacy panel"
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-6">
        {/* Active Hop Path */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Active Request Path
            </h3>
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Relay Active
            </span>
          </div>

          <div className="p-3.5 rounded-lg bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
            <div className="flex items-center gap-2.5">
              <Laptop className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                Your Browser
              </span>
              <span className="ml-auto text-slate-400">Isolated Sandbox</span>
            </div>

            <div className="pl-1.5 text-slate-400">
              <ArrowDown className="w-3 h-3" />
            </div>

            <div className="flex items-center gap-2.5">
              <Server className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                Veil Express Relay
              </span>
              <span className="ml-auto text-emerald-700 dark:text-emerald-400">
                Strips Headers
              </span>
            </div>

            <div className="pl-1.5 text-slate-400">
              <ArrowDown className="w-3 h-3" />
            </div>

            <div className="flex items-center gap-2.5">
              <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                Destination Host
              </span>
              <span className="ml-auto text-slate-400">Zero Cookies</span>
            </div>
          </div>
        </section>

        {/* Real Session Privacy Counters */}
        <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            This Session
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Pages Relayed</p>
              <p className="text-lg font-mono font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                {metrics.pagesRelayed}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Scripts Stripped</p>
              <p className="text-lg font-mono font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                {metrics.scriptsStripped}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Trackers Blocked</p>
              <p className="text-lg font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                {metrics.trackersBlocked}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Cookies Dropped</p>
              <p className="text-lg font-mono font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                {metrics.cookiesDropped}
              </p>
            </div>
          </div>
        </section>

        {/* Functional Shield Controls */}
        <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Relay Filtering
          </h3>

          <label className="flex items-start justify-between gap-3 cursor-pointer">
            <div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Block Known Trackers
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Filters analytics scripts and 1x1 tracking pixels before rendering.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.blockTrackers}
              onChange={(e) =>
                onUpdateSettings({ blockTrackers: e.target.checked })
              }
              className="mt-1 h-4 w-4 accent-emerald-600 rounded cursor-pointer shrink-0"
            />
          </label>

          <div className="space-y-2 pt-2">
            <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
              Outbound Request Header Profile
            </p>
            <div className="space-y-1.5">
              {PROFILE_OPTIONS.map((option) => {
                const selected = settings.headerProfile === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onUpdateSettings({ headerProfile: option.id })}
                    className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                      selected
                        ? 'bg-emerald-500/10 border-emerald-500/60 text-slate-900 dark:text-white'
                        : 'bg-white dark:bg-[#141A26] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <p className="text-xs font-medium">{option.label}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {option.detail}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Local Tor SOCKS5 & OS VPN Status */}
        <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tor Daemon &amp; OS VPN
            </h3>
            <button
              type="button"
              onClick={onRefreshNetwork}
              disabled={checkingNetwork}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <RefreshCw
                className={`w-3 h-3 ${checkingNetwork ? 'animate-spin' : ''}`}
              />
              <span>Recheck</span>
            </button>
          </div>

          <div className="p-3 rounded-lg bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">
                Local Tor SOCKS5
              </span>
              <span
                className={`font-mono font-medium ${
                  networkStatus?.torDaemonReachable
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {networkStatus?.torDaemonReachable
                  ? `127.0.0.1:${networkStatus.torPort}`
                  : 'Not running'}
              </span>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Direct <code className="font-mono">.onion</code> sites require a local Tor circuit. You can still browse verified clearnet mirrors here, or review audited free VPN &amp; Tor tools on Privacy Guides.
            </p>

            <button
              type="button"
              onClick={() => onNavigate('https://www.privacyguides.org/en/vpn/')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline pt-1"
            >
              <Lock className="w-3 h-3" />
              <span>View audited free VPN guide</span>
            </button>
          </div>
        </section>

        {/* Wipe Session Button */}
        <section className="pt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onWipeSession}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/25 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Wipe Session &amp; Reset Identity</span>
          </button>
        </section>
      </div>
    </aside>
  );
}
