export type HeaderProfile = 'standard' | 'strict' | 'tor-headers';

export type PageViewMode = 'reader' | 'sandbox' | 'links' | 'headers';

export type ReaderBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string; links: Array<{ text: string; href: string }> }
  | { type: 'quote'; text: string }
  | { type: 'list'; items: string[] };

export interface ExtractedLink {
  text: string;
  href: string;
  host: string;
  isExternal: boolean;
}

export interface FetchedPageData {
  ok: boolean;
  statusCode: number;
  finalUrl: string;
  contentType: string;
  elapsedMs: number;
  redirectChain: string[];
  cookiesDroppedCount: number;
  scriptsStrippedCount: number;
  trackersBlocked: string[];
  responseHeaders: Record<string, string>;
  reader: {
    title: string;
    description: string;
    siteName: string;
    blocks: ReaderBlock[];
  };
  links: ExtractedLink[];
  sanitizedHtml: string;
}

export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  source: string;
  displayHost: string;
}

export interface SearchResponseData {
  query: string;
  elapsedMs: number;
  results: SearchResultItem[];
}

export interface NetworkStatusData {
  relayActive: boolean;
  relayMode: string;
  torDaemonReachable: boolean;
  torPort: number | null;
  protections: string[];
}

export type TabContentKind = 'home' | 'web' | 'search' | 'onion';

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  kind: TabContentKind;
  history: string[];
  historyIndex: number;
  loading: boolean;
  error: string | null;
  pageData: FetchedPageData | null;
  searchData: SearchResponseData | null;
  viewMode: PageViewMode;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
}

export interface OnionDirectoryEntry {
  id: string;
  name: string;
  category: 'Search & Indexes' | 'Journalism' | 'Privacy & Security' | 'Knowledge & Archives';
  description: string;
  onionUrl: string;
  clearnetUrl: string;
  verifiedBy: string;
}

export interface PrivacySettings {
  relayEnabled: boolean;
  blockTrackers: boolean;
  headerProfile: HeaderProfile;
  clearOnCloseNote: boolean;
}

export interface SessionMetrics {
  pagesRelayed: number;
  scriptsStripped: number;
  trackersBlocked: number;
  cookiesDropped: number;
}
