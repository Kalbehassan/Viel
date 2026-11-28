import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns/promises';
import net from 'net';
import http from 'http';
import https from 'https';
import * as cheerio from 'cheerio';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_URL_LENGTH = 2048;
const MAX_RESPONSE_BYTES = 2_500_000; // 2.5 MB cap
const FETCH_TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;
const ALLOWED_WEB_PORTS = new Set(['', '80', '443']);

const KNOWN_TRACKER_PATTERNS = [
  'google-analytics.com',
  'googletagmanager.com',
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'facebook.net',
  'connect.facebook.net',
  'fbcdn.net',
  'pixel.facebook.com',
  'hotjar.com',
  'segment.io',
  'segment.com',
  'mixpanel.com',
  'scorecardresearch.com',
  'quantserve.com',
  'criteo.com',
  'taboola.com',
  'outbrain.com',
  'amazon-adsystem.com',
  'clarity.ms',
  'amplitude.com',
  'fullstory.com',
  'optimizely.com',
  'newrelic.com',
  'nr-data.net',
  'sentry.io',
  'adnxs.com',
  'pubmatic.com',
  'rubiconproject.com',
  'openx.net',
  'ads-twitter.com',
  'analytics.tiktok.com',
  'snap.licdn.com',
  'px.ads.linkedin.com',
  'chartbeat.com',
  'parsely.com',
  'omtrdc.net',
  'demdex.net',
  'krxd.net',
  'bing.com/bat',
  'mc.yandex.ru',
];

const HEADER_PROFILES: Record<string, Record<string, string>> = {
  standard: {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; rv:128.0) Gecko/20100101 Firefox/128.0',
    Accept:
      'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
    'Accept-Encoding': 'identity',
    DNT: '1',
    'Sec-GPC': '1',
    'Upgrade-Insecure-Requests': '1',
  },
  strict: {
    'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0',
    Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
    'Accept-Encoding': 'identity',
    DNT: '1',
    'Sec-GPC': '1',
  },
  'tor-headers': {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0',
    Accept:
      'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
    'Accept-Encoding': 'identity',
    DNT: '1',
    'Sec-GPC': '1',
    'Upgrade-Insecure-Requests': '1',
  },
};

// Sliding-window in-memory rate limiter for relay API routes
function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((ts) => now - ts < windowMs);

    if (recent.length >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'Rate limit exceeded. Please wait briefly before making another relay request.',
      });
      return;
    }

    recent.push(now);
    hits.set(key, recent);

    // Opportunistic cleanup so map stays bounded
    if (hits.size > 500) {
      for (const [k, list] of hits.entries()) {
        if (list.every((ts) => now - ts >= windowMs)) {
          hits.delete(k);
        }
      }
    }

    next();
  };
}

// Reject cross-site browser requests to relay API endpoints
function blockCrossSiteApiCalls(req: Request, res: Response, next: NextFunction) {
  const fetchSite = req.headers['sec-fetch-site'];
  if (typeof fetchSite === 'string' && fetchSite.toLowerCase() === 'cross-site') {
    res.status(403).json({ error: 'Cross-site requests to relay endpoints are not permitted.' });
    return;
  }
  next();
}

function isPrivateIpv4Octets(a: number, b: number, c: number, d: number): boolean {
  if ([a, b, c, d].some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24 TEST-NET-1
  if (a === 192 && b === 88 && c === 99) return true; // 6to4 relay anycast
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved (224.0.0.0/4, 240.0.0.0/4)
  return false;
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4) return true;
  return isPrivateIpv4Octets(parts[0], parts[1], parts[2], parts[3]);
}

// Parse any valid IPv6 literal (compressed, uncompressed, or IPv4-embedded) into 8 16-bit words
function parseIpv6ToWords(rawIp: string): number[] | null {
  const zoneIdx = rawIp.indexOf('%');
  const ip = (zoneIdx >= 0 ? rawIp.slice(0, zoneIdx) : rawIp).toLowerCase().trim();
  if (!net.isIPv6(ip)) return null;

  let working = ip;
  // Convert trailing dotted-quad IPv4 segment (e.g. ::ffff:127.0.0.1) into two hex words
  if (working.includes('.')) {
    const lastColon = working.lastIndexOf(':');
    if (lastColon < 0) return null;
    const ipv4Part = working.slice(lastColon + 1);
    if (!net.isIPv4(ipv4Part)) return null;
    const octets = ipv4Part.split('.').map(Number);
    const w1 = ((octets[0] << 8) | octets[1]).toString(16);
    const w2 = ((octets[2] << 8) | octets[3]).toString(16);
    working = `${working.slice(0, lastColon)}:${w1}:${w2}`;
  }

  const halves = working.split('::');
  if (halves.length > 2) return null;

  const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if (halves.length === 1 && missing !== 0) return null;
  if (missing < 0) return null;

  const fullParts = [...left, ...Array(missing).fill('0'), ...right];
  if (fullParts.length !== 8) return null;

  const words = fullParts.map((hex) => parseInt(hex, 16));
  if (words.some((w) => Number.isNaN(w) || w < 0 || w > 0xffff)) return null;
  return words;
}

function isPrivateIp(ip: string): boolean {
  const lower = ip.toLowerCase().trim();
  if (net.isIPv4(lower)) {
    return isPrivateIpv4(lower);
  }
  if (net.isIPv6(lower)) {
    const words = parseIpv6ToWords(lower);
    if (!words) return true;

    const allZeroPrefix6 =
      words[0] === 0 &&
      words[1] === 0 &&
      words[2] === 0 &&
      words[3] === 0 &&
      words[4] === 0 &&
      words[5] === 0;

    // ::/128 (unspecified) and ::1/128 (loopback)
    if (allZeroPrefix6 && words[6] === 0 && (words[7] === 0 || words[7] === 1)) {
      return true;
    }

    // IPv4-compatible ::/96
    if (allZeroPrefix6) {
      const a = (words[6] >> 8) & 0xff;
      const b = words[6] & 0xff;
      const c = (words[7] >> 8) & 0xff;
      const d = words[7] & 0xff;
      return isPrivateIpv4Octets(a, b, c, d);
    }

    // IPv4-mapped ::ffff:0:0/96
    if (
      words[0] === 0 &&
      words[1] === 0 &&
      words[2] === 0 &&
      words[3] === 0 &&
      words[4] === 0 &&
      words[5] === 0xffff
    ) {
      const a = (words[6] >> 8) & 0xff;
      const b = words[6] & 0xff;
      const c = (words[7] >> 8) & 0xff;
      const d = words[7] & 0xff;
      return isPrivateIpv4Octets(a, b, c, d);
    }

    // NAT64 64:ff9b::/96 and 64:ff9b:1::/48
    if (words[0] === 0x0064 && words[1] === 0xff9b) {
      return true;
    }

    // Discard-only 100::/64
    if (words[0] === 0x0100 && words[1] === 0 && words[2] === 0 && words[3] === 0) {
      return true;
    }

    // Teredo 2001:0000::/32 and Documentation 2001:db8::/32
    if (words[0] === 0x2001 && (words[1] === 0x0000 || words[1] === 0x0db8)) {
      return true;
    }

    // 6to4 2002::/16 (embeds IPv4 in words[1] and words[2])
    if (words[0] === 0x2002) {
      const a = (words[1] >> 8) & 0xff;
      const b = words[1] & 0xff;
      const c = (words[2] >> 8) & 0xff;
      const d = words[2] & 0xff;
      return isPrivateIpv4Octets(a, b, c, d);
    }

    // Unique local fc00::/7
    if ((words[0] & 0xfe00) === 0xfc00) return true;
    // Link-local fe80::/10
    if ((words[0] & 0xffc0) === 0xfe80) return true;
    // Deprecated site-local fec0::/10
    if ((words[0] & 0xffc0) === 0xfec0) return true;
    // Multicast ff00::/8
    if ((words[0] & 0xff00) === 0xff00) return true;

    return false;
  }
  return true;
}

function stripIpv6Brackets(hostname: string): string {
  return hostname.startsWith('[') && hostname.endsWith(']')
    ? hostname.slice(1, -1)
    : hostname;
}

function isSafeHttpUrl(raw: string): URL | null {
  if (!raw || raw.length > MAX_URL_LENGTH) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    if (!ALLOWED_WEB_PORTS.has(parsed.port)) {
      return null;
    }
    if (!parsed.hostname) return null;
    const host = stripIpv6Brackets(parsed.hostname.toLowerCase());
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === 'metadata.google.internal'
    ) {
      return null;
    }
    if (net.isIP(host) && isPrivateIp(host)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

interface ValidatedTarget {
  url: URL;
  pinnedIp: string;
  pinnedFamily: 4 | 6;
}

async function validatePublicTarget(rawUrl: string): Promise<ValidatedTarget> {
  const parsed = isSafeHttpUrl(rawUrl);
  if (!parsed) {
    throw new Error('Only standard public http:// and https:// web URLs on ports 80/443 are allowed.');
  }

  const host = stripIpv6Brackets(parsed.hostname.toLowerCase());
  if (host.endsWith('.onion')) {
    throw new Error('ONION_REQUIRES_TOR');
  }

  const ipType = net.isIP(host);
  if (ipType === 4 || ipType === 6) {
    if (isPrivateIp(host)) {
      throw new Error('Blocked private or internal IP address.');
    }
    return { url: parsed, pinnedIp: host, pinnedFamily: ipType };
  }

  let addresses: Array<{ address: string; family: number }>;
  try {
    addresses = await dns.lookup(host, { all: true });
  } catch {
    throw new Error('Could not resolve destination domain.');
  }

  if (!addresses.length) {
    throw new Error('No public DNS records found for destination domain.');
  }

  for (const record of addresses) {
    if (isPrivateIp(record.address)) {
      throw new Error('Target domain resolves to a restricted private network address.');
    }
  }

  const first = addresses[0];
  const family: 4 | 6 = first.family === 6 ? 6 : 4;
  return { url: parsed, pinnedIp: first.address, pinnedFamily: family };
}

interface PinnedHttpResult {
  statusCode: number;
  headers: http.IncomingHttpHeaders;
  bodyText: string;
}

// Perform HTTP/HTTPS GET strictly pinned to the already-validated public IP to prevent DNS rebinding
function pinnedGetRequest(
  target: ValidatedTarget,
  headers: Record<string, string>,
  timeoutMs: number,
  maxBytes: number
): Promise<PinnedHttpResult> {
  return new Promise((resolve, reject) => {
    const isHttps = target.url.protocol === 'https:';
    const port = target.url.port ? Number(target.url.port) : isHttps ? 443 : 80;
    const hostHeader = target.url.port ? `${target.url.hostname}:${target.url.port}` : target.url.hostname;

    const pinnedLookup = (
      _hostname: string,
      options: unknown,
      callback: (...args: unknown[]) => void
    ) => {
      if (typeof options === 'object' && options !== null && (options as { all?: boolean }).all) {
        callback(null, [{ address: target.pinnedIp, family: target.pinnedFamily }]);
      } else {
        callback(null, target.pinnedIp, target.pinnedFamily);
      }
    };

    const requestOptions: https.RequestOptions = {
      protocol: target.url.protocol,
      hostname: target.url.hostname,
      port,
      path: `${target.url.pathname}${target.url.search}`,
      method: 'GET',
      headers: {
        ...headers,
        Host: hostHeader,
      },
      lookup: pinnedLookup as unknown as https.RequestOptions['lookup'],
      ...(isHttps ? { servername: stripIpv6Brackets(target.url.hostname) } : {}),
    };

    const client = isHttps ? https : http;
    let settled = false;

    const finishError = (err: Error) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    const req = client.request(requestOptions, (res) => {
      const statusCode = res.statusCode ?? 0;
      const chunks: Buffer[] = [];
      let total = 0;

      // For redirects, do not download body
      if (statusCode >= 300 && statusCode < 400) {
        res.resume();
        if (!settled) {
          settled = true;
          resolve({ statusCode, headers: res.headers, bodyText: '' });
        }
        return;
      }

      res.on('data', (chunk: Buffer) => {
        if (settled) return;
        total += chunk.length;
        if (total > maxBytes) {
          const allowed = chunk.subarray(0, Math.max(0, chunk.length - (total - maxBytes)));
          if (allowed.length > 0) chunks.push(allowed);
          res.destroy();
          settled = true;
          resolve({
            statusCode,
            headers: res.headers,
            bodyText: Buffer.concat(chunks).toString('utf-8'),
          });
          return;
        }
        chunks.push(chunk);
      });

      res.on('end', () => {
        if (settled) return;
        settled = true;
        resolve({
          statusCode,
          headers: res.headers,
          bodyText: Buffer.concat(chunks).toString('utf-8'),
        });
      });

      res.on('error', () => {
        finishError(new Error('Connection interrupted while reading destination response.'));
      });
    });

    req.setTimeout(timeoutMs, () => {
      req.destroy();
      finishError(new Error('Destination host timed out.'));
    });

    req.on('error', () => {
      finishError(new Error('Unable to connect to destination host.'));
    });

    req.end();
  });
}

async function fetchWithSafeRedirects(
  startUrl: string,
  headers: Record<string, string>
): Promise<{ response: PinnedHttpResult; finalUrl: string; redirectChain: string[] }> {
  let currentUrl = startUrl;
  const redirectChain: string[] = [];

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const validated = await validatePublicTarget(currentUrl);
    const targetHost = stripIpv6Brackets(validated.url.hostname.toLowerCase());
    const hopHeaders =
      targetHost === 'wikipedia.org' ||
      targetHost.endsWith('.wikipedia.org') ||
      targetHost === 'wikimedia.org' ||
      targetHost.endsWith('.wikimedia.org')
        ? {
            ...headers,
            'User-Agent': 'VeilPrivacyBrowser/1.0 (https://veil.local; privacy-browser)',
          }
        : headers;
    const res = await pinnedGetRequest(validated, hopHeaders, FETCH_TIMEOUT_MS, MAX_RESPONSE_BYTES);

    if (res.statusCode >= 300 && res.statusCode < 400) {
      const rawLocation = res.headers.location;
      const location = Array.isArray(rawLocation) ? rawLocation[0] : rawLocation;
      if (!location) {
        return { response: res, finalUrl: validated.url.toString(), redirectChain };
      }
      if (hop === MAX_REDIRECTS) {
        throw new Error('Too many redirects from destination host.');
      }
      let nextUrl: string;
      try {
        nextUrl = new URL(location, validated.url.toString()).toString();
      } catch {
        throw new Error('Destination returned an invalid redirect location.');
      }
      redirectChain.push(`${res.statusCode} -> ${nextUrl}`);
      currentUrl = nextUrl;
      continue;
    }

    return { response: res, finalUrl: validated.url.toString(), redirectChain };
  }

  throw new Error('Redirect limit exceeded.');
}

function matchTrackerHost(rawUrl: string): string | null {
  const lower = rawUrl.toLowerCase();
  for (const pattern of KNOWN_TRACKER_PATTERNS) {
    if (lower.includes(pattern)) {
      return pattern;
    }
  }
  return null;
}

function resolveSafeHref(rawHref: string | undefined, baseUrl: string): string | null {
  if (!rawHref) return null;
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('file:')
  ) {
    return null;
  }
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return null;
    }
    if (resolved.username || resolved.password) {
      return null;
    }
    return resolved.toString();
  } catch {
    return null;
  }
}

// Sanitize inline CSS blocks/attributes to eliminate external URL requests (IP leaks) and legacy CSS script vectors
function sanitizeCssText(css: string): string {
  return css
    .replace(/<\/style/gi, '')
    .replace(/@import[^;]*;?/gi, '')
    .replace(/url\s*\([^)]*\)/gi, 'none')
    .replace(/expression\s*\([^)]*\)/gi, 'none')
    .replace(/-moz-binding\s*:[^;"]*;?/gi, '')
    .replace(/behavior\s*:[^;"]*;?/gi, '');
}

function probeLocalTcpPort(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port });
    const timer = setTimeout(() => {
      socket.destroy();
      resolve(false);
    }, 300);

    socket.once('connect', () => {
      clearTimeout(timer);
      socket.destroy();
      resolve(true);
    });

    socket.once('error', () => {
      clearTimeout(timer);
      socket.destroy();
      resolve(false);
    });
  });
}

function extractReaderAndSanitize(html: string, finalUrl: string, blockTrackers: boolean) {
  const $ = cheerio.load(html);
  const pageHost = new URL(finalUrl).hostname;

  const trackersFound = new Set<string>();
  let scriptsStrippedCount = 0;

  // Inspect and strip all script tags
  $('script').each((_, el) => {
    scriptsStrippedCount += 1;
    const src = $(el).attr('src') || '';
    const inlineContent = $(el).text() || '';
    const tracker = matchTrackerHost(src) || matchTrackerHost(inlineContent);
    if (tracker) {
      trackersFound.add(tracker);
    }
    $(el).remove();
  });

  // Remove dangerous embedded elements and any external resource fetchers that could leak client IP
  $(
    'iframe, object, embed, applet, frame, frameset, base, link, form, input, button, select, textarea, svg, math, template, noscript, audio, video, source, track, picture'
  ).each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('href') || $(el).attr('data') || '';
    const tracker = matchTrackerHost(src);
    if (tracker) trackersFound.add(tracker);
    $(el).remove();
  });

  // Remove meta refresh & existing CSP meta tags so we control sandbox CSP cleanly
  $('meta[http-equiv]').each((_, el) => {
    const equiv = ($(el).attr('http-equiv') || '').toLowerCase();
    if (equiv === 'refresh' || equiv === 'content-security-policy') {
      $(el).remove();
    }
  });

  // Extract metadata before stripping layout chrome
  const title =
    $('meta[property="og:title"]').attr('content')?.trim() ||
    $('title').first().text().trim() ||
    pageHost;
  const description =
    $('meta[property="og:description"]').attr('content')?.trim() ||
    $('meta[name="description"]').attr('content')?.trim() ||
    '';
  const siteName =
    $('meta[property="og:site_name"]').attr('content')?.trim() || pageHost;

  // Sanitize <style> blocks to remove @import and url(...) external leaks
  $('style').each((_, el) => {
    const rawCss = $(el).text() || '';
    $(el).text(sanitizeCssText(rawCss));
  });

  // Strip inline event handlers, unsafe URIs, and external subresource fetches across all elements
  $('*').each((_, el) => {
    const elem = $(el);
    const attribs = (el as { attribs?: Record<string, string> }).attribs || {};
    for (const [attrName, attrVal] of Object.entries(attribs)) {
      const lowerAttr = attrName.toLowerCase();
      if (lowerAttr.startsWith('on')) {
        elem.removeAttr(attrName);
        continue;
      }
      if (lowerAttr === 'style') {
        const cleaned = sanitizeCssText(attrVal || '');
        if (cleaned.trim()) {
          elem.attr('style', cleaned);
        } else {
          elem.removeAttr('style');
        }
        continue;
      }
      if (lowerAttr === 'src' || lowerAttr === 'href' || lowerAttr === 'action' || lowerAttr === 'poster' || lowerAttr === 'ping') {
        const val = (attrVal || '').trim();
        const tracker = matchTrackerHost(val);
        if (tracker && blockTrackers) {
          trackersFound.add(tracker);
        }
        if (lowerAttr === 'ping' || lowerAttr === 'poster' || lowerAttr === 'action') {
          elem.removeAttr(attrName);
          continue;
        }
        if (lowerAttr === 'src') {
          // Strip direct external image fetches in sandboxed preview to guarantee zero client IP leak
          elem.removeAttr('src');
          continue;
        }
        const safeUrl = resolveSafeHref(val, finalUrl);
        if (safeUrl) {
          elem.attr(attrName, safeUrl);
        } else if (val && !val.startsWith('#')) {
          elem.removeAttr(attrName);
        }
      }
      if (lowerAttr === 'srcset' || lowerAttr === 'background') {
        elem.removeAttr(attrName);
      }
    }
  });

  // Remove empty/1x1 tracking pixels and replace images with non-fetching descriptive placeholders
  $('img').each((_, el) => {
    const w = $(el).attr('width');
    const h = $(el).attr('height');
    const alt = ($(el).attr('alt') || '').trim();
    if ((w === '1' && h === '1') || (w === '0' && h === '0') || !alt) {
      $(el).remove();
    } else {
      $(el).replaceWith(
        `<span class="veil-img-placeholder">[Image blocked to protect your IP: ${cheerio.load('<span></span>')('span').text(alt.slice(0, 120)).html()}]</span>`
      );
    }
  });

  // Extract validated links for the interactive Links panel
  const seenLinks = new Set<string>();
  const links: Array<{ text: string; href: string; host: string; isExternal: boolean }> = [];
  $('a[href]').each((_, el) => {
    const href = resolveSafeHref($(el).attr('href'), finalUrl);
    if (!href || seenLinks.has(href)) return;
    const text = $(el).text().replace(/\s+/g, ' ').trim();
    if (!text || text.length < 2) return;
    seenLinks.add(href);
    try {
      const u = new URL(href);
      links.push({
        text: text.slice(0, 140),
        href,
        host: u.hostname,
        isExternal: u.hostname !== pageHost,
      });
    } catch {
      // skip invalid
    }
  });

  // Extract clean Reader Mode blocks from main/article or body
  const $reader = cheerio.load($.html());
  $reader('nav, footer, aside, header, style').remove();
  const rootContainer =
    $reader('article').first().length > 0
      ? $reader('article').first()
      : $reader('main').first().length > 0
        ? $reader('main').first()
        : $reader('body').first();

  type ReaderBlock =
    | { type: 'heading'; level: number; text: string }
    | { type: 'paragraph'; text: string; links: Array<{ text: string; href: string }> }
    | { type: 'quote'; text: string }
    | { type: 'list'; items: string[] };

  const blocks: ReaderBlock[] = [];
  const seenText = new Set<string>();

  rootContainer.find('h1, h2, h3, h4, p, blockquote, ul, ol').each((_, el) => {
    if (blocks.length >= 90) return;
    const tag = ((el as { tagName?: string }).tagName || '').toLowerCase();

    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
      const text = $reader(el).text().replace(/\s+/g, ' ').trim();
      if (text.length >= 2 && text.length <= 240 && !seenText.has(text)) {
        seenText.add(text);
        blocks.push({ type: 'heading', level: Number(tag[1]), text });
      }
      return;
    }

    if (tag === 'p') {
      const text = $reader(el).text().replace(/\s+/g, ' ').trim();
      if (text.length >= 24 && !seenText.has(text)) {
        seenText.add(text);
        const inlineLinks: Array<{ text: string; href: string }> = [];
        $reader(el)
          .find('a[href]')
          .each((__, aEl) => {
            const href = resolveSafeHref($reader(aEl).attr('href'), finalUrl);
            const linkText = $reader(aEl).text().replace(/\s+/g, ' ').trim();
            if (href && linkText.length >= 2 && inlineLinks.length < 6) {
              inlineLinks.push({ text: linkText.slice(0, 80), href });
            }
          });
        blocks.push({ type: 'paragraph', text, links: inlineLinks });
      }
      return;
    }

    if (tag === 'blockquote') {
      const text = $reader(el).text().replace(/\s+/g, ' ').trim();
      if (text.length >= 16 && !seenText.has(text)) {
        seenText.add(text);
        blocks.push({ type: 'quote', text });
      }
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      const items: string[] = [];
      $reader(el)
        .children('li')
        .each((__, li) => {
          const itemText = $reader(li).text().replace(/\s+/g, ' ').trim();
          if (itemText.length >= 6 && itemText.length <= 360) {
            items.push(itemText);
          }
        });
      if (items.length >= 2 && items.length <= 20) {
        const key = items.slice(0, 2).join('|');
        if (!seenText.has(key)) {
          seenText.add(key);
          blocks.push({ type: 'list', items });
        }
      }
    }
  });

  // Build zero-network-leak sandboxed preview HTML: no remote images, fonts, stylesheets, or scripts can fire
  const strictCsp =
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'none'; font-src 'none'; connect-src 'none'; media-src 'none'; form-action 'none';">` +
    `<meta name="referrer" content="no-referrer">` +
    `<style>body{max-width:960px;margin:0 auto;padding:24px;overflow-x:hidden;word-wrap:break-word;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#0f172a;background:#ffffff;}a{pointer-events:none;color:#047857;text-decoration:underline;}.veil-img-placeholder{display:inline-block;padding:2px 6px;font-size:12px;color:#475569;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:4px;}</style>`;

  if ($('head').length > 0) {
    $('head').prepend(strictCsp);
  } else {
    $.root().prepend(`<head>${strictCsp}</head>`);
  }

  return {
    title,
    description,
    siteName,
    blocks,
    links: links.slice(0, 120),
    scriptsStrippedCount,
    trackersBlocked: Array.from(trackersFound),
    sanitizedHtml: $.html(),
  };
}

function getHeaderString(headers: http.IncomingHttpHeaders, name: string): string {
  const val = headers[name.toLowerCase()];
  if (Array.isArray(val)) return val.join(', ');
  return typeof val === 'string' ? val : '';
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  // Baseline security headers (iframe-compatible for AI Studio preview)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Protect all /api/* routes from cross-site abuse and caching
  app.use('/api', blockCrossSiteApiCalls, (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    next();
  });

  const networkStatusLimiter = createRateLimiter(30, 60_000);
  const relayLimiter = createRateLimiter(45, 60_000);

  // Honest network status endpoint: reports real Express relay state + checks for local Tor daemon
  app.get('/api/network-status', networkStatusLimiter, async (_req: Request, res: Response) => {
    const [tor9050, tor9150] = await Promise.all([
      probeLocalTcpPort(9050),
      probeLocalTcpPort(9150),
    ]);

    const torPort = tor9050 ? 9050 : tor9150 ? 9150 : null;

    res.json({
      relayActive: true,
      relayMode: 'Server-Side Privacy Relay',
      torDaemonReachable: torPort !== null,
      torPort,
      protections: [
        'Client IP hidden from destination sites via IP-pinned Express Relay',
        'Zero external subresource fetches in Sandboxed Preview',
        'Third-party cookies & Referer headers stripped',
        'JavaScript, forms, and known trackers stripped before rendering',
      ],
    });
  });

  // Real server-side privacy proxy fetch endpoint with IP-pinned DNS rebinding protection & zero-leak HTML sanitization
  app.get('/api/fetch', relayLimiter, async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const profileKey =
      typeof req.query.profile === 'string' && HEADER_PROFILES[req.query.profile]
        ? req.query.profile
        : 'standard';
    const blockTrackers = req.query.blockTrackers !== 'false';

    if (!rawUrl || rawUrl.length > MAX_URL_LENGTH) {
      res.status(400).json({ error: 'Please provide a valid public web URL.' });
      return;
    }

    const startedAt = Date.now();

    try {
      const headers = { ...HEADER_PROFILES[profileKey] };
      const { response, finalUrl, redirectChain } = await fetchWithSafeRedirects(rawUrl, headers);
      const elapsedMs = Date.now() - startedAt;

      const contentType = getHeaderString(response.headers, 'content-type') || 'text/plain';
      const setCookieRaw = response.headers['set-cookie'];
      const cookiesDroppedCount = Array.isArray(setCookieRaw)
        ? setCookieRaw.length
        : setCookieRaw
          ? 1
          : 0;

      // Collect safe response headers for inspection (never echo cookies back to client)
      const inspectHeaders: Record<string, string> = {};
      const allowedInspectKeys = [
        'content-type',
        'server',
        'strict-transport-security',
        'content-security-policy',
        'x-frame-options',
        'x-content-type-options',
        'referrer-policy',
        'permissions-policy',
        'cache-control',
        'x-powered-by',
      ];
      for (const key of allowedInspectKeys) {
        const val = getHeaderString(response.headers, key);
        if (val) {
          inspectHeaders[key] = val.slice(0, 260);
        }
      }

      const rawText = response.bodyText;

      if (contentType.toLowerCase().includes('text/html') || contentType.toLowerCase().includes('application/xhtml')) {
        const parsed = extractReaderAndSanitize(rawText, finalUrl, blockTrackers);
        res.json({
          ok: response.statusCode >= 200 && response.statusCode < 400,
          statusCode: response.statusCode,
          finalUrl,
          contentType,
          elapsedMs,
          redirectChain,
          cookiesDroppedCount,
          scriptsStrippedCount: parsed.scriptsStrippedCount,
          trackersBlocked: parsed.trackersBlocked,
          responseHeaders: inspectHeaders,
          reader: {
            title: parsed.title,
            description: parsed.description,
            siteName: parsed.siteName,
            blocks: parsed.blocks,
          },
          links: parsed.links,
          sanitizedHtml: parsed.sanitizedHtml,
        });
        return;
      }

      // Plain text / JSON / XML safe rendering
      const previewText = rawText.slice(0, 60_000);
      res.json({
        ok: response.statusCode >= 200 && response.statusCode < 400,
        statusCode: response.statusCode,
        finalUrl,
        contentType,
        elapsedMs,
        redirectChain,
        cookiesDroppedCount,
        scriptsStrippedCount: 0,
        trackersBlocked: [],
        responseHeaders: inspectHeaders,
        reader: {
          title: new URL(finalUrl).hostname,
          description: `Raw ${contentType} response`,
          siteName: new URL(finalUrl).hostname,
          blocks: [{ type: 'paragraph', text: previewText, links: [] }],
        },
        links: [],
        sanitizedHtml: '',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to reach destination host.';
      if (message === 'ONION_REQUIRES_TOR') {
        res.status(422).json({
          code: 'ONION_REQUIRES_TOR',
          error: 'Direct .onion hidden services require an active local Tor SOCKS5 daemon (127.0.0.1:9050).',
        });
        return;
      }
      res.status(502).json({ error: message });
    }
  });

  // Real private meta-search endpoint (DuckDuckGo HTML + Wikipedia API, zero client cookies)
  app.get('/api/search', relayLimiter, async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q || q.length > 240) {
      res.status(400).json({ error: 'Please provide a search query under 240 characters.' });
      return;
    }

    const startedAt = Date.now();
    const results: Array<{
      title: string;
      url: string;
      snippet: string;
      source: string;
      displayHost: string;
    }> = [];
    const seenUrls = new Set<string>();

    // 1. DuckDuckGo HTML lightweight endpoint (no tracking cookies, IP-pinned)
    const ddgPromise = (async () => {
      try {
        const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`;
        const validated = await validatePublicTarget(ddgUrl);
        const response = await pinnedGetRequest(validated, HEADER_PROFILES.standard, 7000, 800_000);
        if (response.statusCode < 200 || response.statusCode >= 300) return;

        const $ = cheerio.load(response.bodyText);
        $('.result').each((_, el) => {
          const linkEl = $(el).find('a.result__a').first();
          const title = linkEl.text().replace(/\s+/g, ' ').trim();
          let rawHref = linkEl.attr('href') || '';
          const snippet = $(el).find('.result__snippet').first().text().replace(/\s+/g, ' ').trim();

          if (rawHref.includes('uddg=')) {
            try {
              const parsed = new URL(rawHref.startsWith('//') ? `https:${rawHref}` : rawHref);
              const uddg = parsed.searchParams.get('uddg');
              if (uddg) rawHref = uddg;
            } catch {
              // ignore
            }
          } else if (rawHref.startsWith('//')) {
            rawHref = `https:${rawHref}`;
          }

          const safe = isSafeHttpUrl(rawHref);
          if (safe && title && !seenUrls.has(safe.toString())) {
            seenUrls.add(safe.toString());
            results.push({
              title,
              url: safe.toString(),
              snippet: snippet || 'Private web search result routed through Veil Relay.',
              source: 'DuckDuckGo',
              displayHost: safe.hostname.replace(/^www\./, ''),
            });
          }
        });
      } catch {
        // Fallback to Wikipedia results seamlessly
      }
    })();

    // 2. Wikipedia OpenSearch API (fast, reliable, always public, IP-pinned)
    const wikiPromise = (async () => {
      try {
        const wikiUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&limit=6&namespace=0&format=json&search=${encodeURIComponent(q)}`;
        const validated = await validatePublicTarget(wikiUrl);
        const response = await pinnedGetRequest(
          validated,
          {
            'User-Agent': 'VeilPrivacyBrowser/1.0 (https://veil.local)',
            Accept: 'application/json',
            'Accept-Encoding': 'identity',
          },
          6000,
          400_000
        );
        if (response.statusCode < 200 || response.statusCode >= 300) return;

        const payload = JSON.parse(response.bodyText) as [string, string[], string[], string[]];
        const titles = payload[1] || [];
        const descriptions = payload[2] || [];
        const urls = payload[3] || [];

        for (let i = 0; i < titles.length; i++) {
          const safe = isSafeHttpUrl(urls[i] || '');
          if (safe && !seenUrls.has(safe.toString())) {
            seenUrls.add(safe.toString());
            results.push({
              title: titles[i],
              url: safe.toString(),
              snippet: descriptions[i] || 'Wikipedia encyclopedia article.',
              source: 'Wikipedia',
              displayHost: 'en.wikipedia.org',
            });
          }
        }
      } catch {
        // ignore
      }
    })();

    await Promise.all([ddgPromise, wikiPromise]);

    res.json({
      query: q,
      elapsedMs: Date.now() - startedAt,
      results: results.slice(0, 18),
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Veil Privacy Browser server listening on http://localhost:${PORT}`);
  });
}

createServer();
