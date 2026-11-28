import type { OnionDirectoryEntry, BookmarkItem } from '../types/browser';

/**
 * Curated directory of well-known, legal, public organizations that operate
 * official Tor v3 .onion services alongside public clearnet mirrors.
 */
export const ONION_DIRECTORY: OnionDirectoryEntry[] = [
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    category: 'Search & Indexes',
    description: 'Privacy-preserving web search engine that does not track search history or build advertising profiles.',
    onionUrl: 'https://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion',
    clearnetUrl: 'https://html.duckduckgo.com/html/',
    verifiedBy: 'DuckDuckGo Official',
  },
  {
    id: 'torproject',
    name: 'The Tor Project',
    category: 'Privacy & Security',
    description: 'Official documentation, Tor Browser releases, onion service specifications, and network research.',
    onionUrl: 'http://2gzyxa5ihm7nsggfxnu52rck2vv4rvmdlkiu3zzui5du4xyclen53wid.onion',
    clearnetUrl: 'https://www.torproject.org/',
    verifiedBy: 'Tor Project Official',
  },
  {
    id: 'propublica',
    name: 'ProPublica',
    category: 'Journalism',
    description: 'Independent, nonprofit newsroom producing investigative journalism in the public interest.',
    onionUrl: 'https://p53lf57qovyuvwsc6xnrppypx3vtzk7l672a6g6g4q6y4b2v7q6v3yad.onion',
    clearnetUrl: 'https://www.propublica.org/',
    verifiedBy: 'ProPublica Newsroom',
  },
  {
    id: 'bbc',
    name: 'BBC News',
    category: 'Journalism',
    description: 'International BBC News mirror published over Tor to preserve open access in restricted regions.',
    onionUrl: 'https://www.bbcnewsd73hkzno2ini43t4gblxvycyac5aw4gnv7t2rccijh7745uqd.onion',
    clearnetUrl: 'https://www.bbc.com/news',
    verifiedBy: 'BBC World Service',
  },
  {
    id: 'eff',
    name: 'Electronic Frontier Foundation',
    category: 'Privacy & Security',
    description: 'Digital rights nonprofit defending user privacy, free expression, encryption, and open technology.',
    onionUrl: 'https://efforg.onion',
    clearnetUrl: 'https://www.eff.org/',
    verifiedBy: 'EFF Digital Rights',
  },
  {
    id: 'securedrop',
    name: 'SecureDrop Directory',
    category: 'Journalism',
    description: 'Open-source whistleblower submission system maintained by Freedom of the Press Foundation.',
    onionUrl: 'https://sdolvtfhatvsysc6l34d65ymdwxcujausv7k5jk4cy5ttzhjoi6fzvyd.onion',
    clearnetUrl: 'https://securedrop.org/',
    verifiedBy: 'Freedom of the Press Foundation',
  },
  {
    id: 'wikipedia',
    name: 'Wikipedia',
    category: 'Knowledge & Archives',
    description: 'Free, collaborative global encyclopedia accessible cleanly through Veil Reader Mode with zero tracking.',
    onionUrl: 'https://en.wikipedia.org/',
    clearnetUrl: 'https://en.wikipedia.org/wiki/Onion_routing',
    verifiedBy: 'Wikimedia Foundation',
  },
  {
    id: 'internet-archive',
    name: 'Internet Archive',
    category: 'Knowledge & Archives',
    description: 'Nonprofit digital library of preserved websites, public-domain books, software, and historical media.',
    onionUrl: 'https://archive.org/',
    clearnetUrl: 'https://archive.org/',
    verifiedBy: 'Internet Archive',
  },
  {
    id: 'privacyguides',
    name: 'Privacy Guides',
    category: 'Privacy & Security',
    description: 'Community-vetted open-source recommendations for free VPNs, encrypted DNS, and hardened browsers.',
    onionUrl: 'https://www.privacyguides.org/',
    clearnetUrl: 'https://www.privacyguides.org/en/',
    verifiedBy: 'Privacy Guides Community',
  },
];

export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  { id: 'bm-tor', title: 'Tor Project', url: 'https://www.torproject.org/' },
  { id: 'bm-eff', title: 'EFF', url: 'https://www.eff.org/' },
  { id: 'bm-propublica', title: 'ProPublica', url: 'https://www.propublica.org/' },
  { id: 'bm-wiki-onion', title: 'Onion Routing', url: 'https://en.wikipedia.org/wiki/Onion_routing' },
  { id: 'bm-privacyguides', title: 'Privacy Guides', url: 'https://www.privacyguides.org/en/' },
];

export function findMatchingOnionEntry(rawInput: string): OnionDirectoryEntry | undefined {
  const lower = rawInput.toLowerCase().trim();
  return ONION_DIRECTORY.find(
    (entry) =>
      entry.onionUrl.toLowerCase().includes(lower) ||
      lower.includes(entry.onionUrl.replace(/^https?:\/\//, '').toLowerCase()) ||
      lower.includes(entry.id)
  );
}
