import { XMLParser } from 'fast-xml-parser';
import { detectFormat, type FeedFormat } from './detector';
import { normalizeDate, decodeEntities } from './normalizer';
import { extractImageUrl } from './sanitizer';

export interface ParsedFeed {
  title: string;
  description: string;
  siteUrl: string;
  items: ParsedFeedItem[];
}

export interface ParsedFeedItem {
  guid: string;
  title: string;
  description: string;
  content: string;
  author: string;
  url: string;
  imageUrl: string | null;
  publishedAt: string | null; // ISO string
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
});

/**
 * Parse an XML feed string (RSS 2.0, Atom, or RSS 1.0/RDF) into a
 * normalized ParsedFeed structure.
 */
export function parseFeed(xml: string, feedUrl: string): ParsedFeed {
  const format = detectFormat(xml);
  const parsed = parser.parse(xml);

  switch (format) {
    case 'rss2':
      return parseRss2(parsed, feedUrl);
    case 'atom':
      return parseAtom(parsed, feedUrl);
    case 'rss1':
      return parseRss1(parsed, feedUrl);
    default:
      throw new Error(`Unknown feed format for URL: ${feedUrl}`);
  }
}

// ---------------------------------------------------------------------------
// RSS 2.0
// ---------------------------------------------------------------------------

function parseRss2(
  parsed: Record<string, unknown>,
  feedUrl: string
): ParsedFeed {
  const rss = parsed.rss as Record<string, unknown> | undefined;
  const channel = (rss?.channel ?? {}) as Record<string, unknown>;
  const rawItems = ensureArray(channel.item);

  return {
    title: text(channel.title),
    description: text(channel.description),
    siteUrl: text(channel.link) || feedUrl,
    items: rawItems.map((item) => parseRss2Item(item, feedUrl)),
  };
}

function parseRss2Item(
  item: Record<string, unknown>,
  feedUrl: string
): ParsedFeedItem {
  const link = text(item.link);
  const guidRaw = item.guid;
  let guid: string;

  if (typeof guidRaw === 'object' && guidRaw !== null) {
    const guidObj = guidRaw as Record<string, unknown>;
    guid = text(guidObj['#text']) || link || feedUrl;
  } else {
    guid = text(guidRaw) || link || feedUrl;
  }

  const contentEncoded = text(item['content:encoded']);
  const contentPlain = text(item.content);
  const description = text(item.description);
  const content = contentEncoded || contentPlain || description;

  const imageUrl = extractImageFromItem(item) || extractImageUrl(content);

  return {
    guid,
    title: decodeEntities(text(item.title)),
    description: decodeEntities(description),
    content,
    author: text(item.author) || text(item['dc:creator']),
    url: link,
    imageUrl,
    publishedAt: normalizeDate(text(item.pubDate) || text(item['dc:date'])),
  };
}

// ---------------------------------------------------------------------------
// Atom
// ---------------------------------------------------------------------------

function parseAtom(
  parsed: Record<string, unknown>,
  feedUrl: string
): ParsedFeed {
  const feed = parsed.feed as Record<string, unknown> | undefined;
  if (!feed) {
    throw new Error('Invalid Atom feed: missing <feed> element');
  }

  const rawEntries = ensureArray(feed.entry);

  return {
    title: textOrObject(feed.title),
    description: textOrObject(feed.subtitle),
    siteUrl: extractAtomLink(feed.link, 'alternate') || feedUrl,
    items: rawEntries.map((entry) => parseAtomEntry(entry, feedUrl)),
  };
}

function parseAtomEntry(
  entry: Record<string, unknown>,
  feedUrl: string
): ParsedFeedItem {
  const link = extractAtomLink(entry.link, 'alternate');
  const id = text(entry.id) || link || feedUrl;

  const contentRaw = entry.content;
  let content: string;
  if (typeof contentRaw === 'object' && contentRaw !== null) {
    const contentObj = contentRaw as Record<string, unknown>;
    content = text(contentObj['#text']) || text(contentObj['$text']) || '';
  } else {
    content = text(contentRaw);
  }

  const summaryRaw = entry.summary;
  let description: string;
  if (typeof summaryRaw === 'object' && summaryRaw !== null) {
    const summaryObj = summaryRaw as Record<string, unknown>;
    description = text(summaryObj['#text']) || text(summaryObj['$text']) || '';
  } else {
    description = text(summaryRaw);
  }

  const authorRaw = entry.author as Record<string, unknown> | undefined;
  const author = authorRaw ? text(authorRaw.name) : '';

  const imageUrl = extractImageUrl(content || description);

  return {
    guid: id,
    title: decodeEntities(textOrObject(entry.title)),
    description: decodeEntities(description),
    content: content || description,
    author,
    url: link,
    imageUrl,
    publishedAt: normalizeDate(
      text(entry.published) || text(entry.updated)
    ),
  };
}

/**
 * Extract a link href from an Atom <link> element which may be a string,
 * an object with @_href, or an array of link objects.
 */
function extractAtomLink(
  link: unknown,
  preferRel: string = 'alternate'
): string {
  if (!link) return '';

  // Single link as string
  if (typeof link === 'string') return link;

  // Single link as object
  if (!Array.isArray(link)) {
    const obj = link as Record<string, unknown>;
    return text(obj['@_href']);
  }

  // Array of links — prefer the one with the matching rel
  const links = link as Array<Record<string, unknown>>;
  const preferred = links.find(
    (l) => text(l['@_rel']) === preferRel
  );
  if (preferred) return text(preferred['@_href']);

  // Fall back to first link with an href
  const first = links.find((l) => l['@_href']);
  return first ? text(first['@_href']) : '';
}

// ---------------------------------------------------------------------------
// RSS 1.0 / RDF
// ---------------------------------------------------------------------------

function parseRss1(
  parsed: Record<string, unknown>,
  feedUrl: string
): ParsedFeed {
  const rdf = (parsed['rdf:RDF'] ?? parsed['RDF'] ?? {}) as Record<
    string,
    unknown
  >;
  const channel = (rdf.channel ?? {}) as Record<string, unknown>;
  const rawItems = ensureArray(rdf.item);

  return {
    title: text(channel.title),
    description: text(channel.description),
    siteUrl: text(channel.link) || feedUrl,
    items: rawItems.map((item) => parseRss1Item(item, feedUrl)),
  };
}

function parseRss1Item(
  item: Record<string, unknown>,
  feedUrl: string
): ParsedFeedItem {
  const link = text(item.link);
  const content =
    text(item['content:encoded']) || text(item.description) || '';
  const imageUrl = extractImageUrl(content);

  return {
    guid: text(item['@_rdf:about']) || link || feedUrl,
    title: decodeEntities(text(item.title)),
    description: decodeEntities(text(item.description)),
    content,
    author: text(item['dc:creator']),
    url: link,
    imageUrl,
    publishedAt: normalizeDate(text(item['dc:date'])),
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Safely coerce a value to a trimmed string. */
function text(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean')
    return String(value);
  return '';
}

/** Handle Atom fields that can be plain text or an object with #text. */
function textOrObject(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return text(obj['#text']) || text(obj['$text']) || '';
  }
  return text(value);
}

/** Ensure a value is an array — handles single item or undefined. */
function ensureArray(
  value: unknown
): Array<Record<string, unknown>> {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return [value as Record<string, unknown>];
}

/**
 * Try to extract an image URL from media-related elements on a feed item
 * (media:thumbnail, media:content, enclosure).
 */
function extractImageFromItem(
  item: Record<string, unknown>
): string | null {
  // media:thumbnail
  const thumbnail = item['media:thumbnail'] as
    | Record<string, unknown>
    | undefined;
  if (thumbnail?.['@_url']) return text(thumbnail['@_url']);

  // media:content
  const mediaContent = item['media:content'] as
    | Record<string, unknown>
    | undefined;
  if (mediaContent?.['@_url'] && text(mediaContent['@_medium']) === 'image') {
    return text(mediaContent['@_url']);
  }
  if (mediaContent?.['@_url'] && text(mediaContent['@_type'])?.startsWith('image/')) {
    return text(mediaContent['@_url']);
  }

  // enclosure with image type
  const enclosure = item.enclosure as Record<string, unknown> | undefined;
  if (enclosure?.['@_url'] && text(enclosure['@_type'])?.startsWith('image/')) {
    return text(enclosure['@_url']);
  }

  return null;
}
