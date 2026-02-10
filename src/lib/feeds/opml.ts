import { XMLParser } from 'fast-xml-parser';

export interface OpmlFeed {
  title: string;
  feedUrl: string;
  siteUrl: string;
  category: string;
}

export interface OpmlParseResult {
  feeds: OpmlFeed[];
  errors: string[];
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
});

/**
 * Parse an OPML XML string into a flat list of feed entries.
 * Walks nested <outline> elements recursively, using parent outlines
 * as category names.
 */
export function parseOpml(xml: string): OpmlParseResult {
  const feeds: OpmlFeed[] = [];
  const errors: string[] = [];

  let parsed: Record<string, unknown>;
  try {
    parsed = parser.parse(xml);
  } catch (err) {
    return {
      feeds: [],
      errors: [
        `Failed to parse OPML XML: ${err instanceof Error ? err.message : String(err)}`,
      ],
    };
  }

  const opml = parsed.opml as Record<string, unknown> | undefined;
  if (!opml) {
    return { feeds: [], errors: ['Invalid OPML: missing <opml> root element'] };
  }

  const body = opml.body as Record<string, unknown> | undefined;
  if (!body) {
    return { feeds: [], errors: ['Invalid OPML: missing <body> element'] };
  }

  const outlines = ensureArray(body.outline);
  for (const outline of outlines) {
    walkOutline(outline, '', feeds, errors);
  }

  return { feeds, errors };
}

/**
 * Recursively walk an OPML <outline> element.
 * If it has an xmlUrl attribute, it's a feed entry.
 * If it has child outlines, it's a category container.
 */
function walkOutline(
  outline: Record<string, unknown>,
  parentCategory: string,
  feeds: OpmlFeed[],
  errors: string[]
): void {
  const feedUrl = getAttrCaseInsensitive(outline, 'xmlUrl');
  const title =
    getAttrCaseInsensitive(outline, 'title') ||
    getAttrCaseInsensitive(outline, 'text') ||
    '';
  const siteUrl = getAttrCaseInsensitive(outline, 'htmlUrl') || '';

  if (feedUrl) {
    // This is a feed entry
    feeds.push({
      title,
      feedUrl,
      siteUrl,
      category: parentCategory,
    });
  } else {
    // This may be a category container — use its title/text as the category name
    const category = title || parentCategory;
    const children = ensureArray(outline.outline);

    if (children.length === 0 && !feedUrl) {
      // Outline with no feed URL and no children — likely an error or empty category
      if (title) {
        // It's just an empty category, not necessarily an error
      }
      return;
    }

    for (const child of children) {
      walkOutline(child, category, feeds, errors);
    }
  }
}

/**
 * Generate a valid OPML 2.0 XML string from a list of feeds.
 * Feeds are grouped by category into nested outlines.
 */
export function generateOpml(
  feeds: Array<{
    title: string;
    feedUrl: string;
    siteUrl: string;
    category: string;
  }>
): string {
  const now = new Date().toUTCString();

  // Group feeds by category
  const categories = new Map<string, typeof feeds>();
  for (const feed of feeds) {
    const cat = feed.category || '';
    if (!categories.has(cat)) {
      categories.set(cat, []);
    }
    categories.get(cat)!.push(feed);
  }

  let body = '';

  // Uncategorized feeds first (no wrapping outline)
  const uncategorized = categories.get('') || [];
  for (const feed of uncategorized) {
    body += `      ${feedToOutline(feed)}\n`;
  }

  // Categorized feeds wrapped in category outlines
  for (const [category, catFeeds] of categories) {
    if (!category) continue; // already handled above

    body += `      <outline text="${escapeXml(category)}" title="${escapeXml(category)}">\n`;
    for (const feed of catFeeds) {
      body += `        ${feedToOutline(feed)}\n`;
    }
    body += `      </outline>\n`;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
  <head>
    <title>Frontpage Feed Subscriptions</title>
    <dateCreated>${now}</dateCreated>
  </head>
  <body>
${body}  </body>
</opml>`;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function feedToOutline(feed: {
  title: string;
  feedUrl: string;
  siteUrl: string;
}): string {
  const parts = [
    `type="rss"`,
    `text="${escapeXml(feed.title)}"`,
    `title="${escapeXml(feed.title)}"`,
    `xmlUrl="${escapeXml(feed.feedUrl)}"`,
  ];

  if (feed.siteUrl) {
    parts.push(`htmlUrl="${escapeXml(feed.siteUrl)}"`);
  }

  return `<outline ${parts.join(' ')} />`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Look up an attribute on an outline object, trying both the fast-xml-parser
 * prefixed form (@_xmlUrl) and plain form, in a case-insensitive manner.
 */
function getAttrCaseInsensitive(
  obj: Record<string, unknown>,
  attrName: string
): string {
  // Try the expected prefixed form first (most common)
  const prefixed = `@_${attrName}`;
  if (typeof obj[prefixed] === 'string') return obj[prefixed] as string;
  if (typeof obj[prefixed] === 'number') return String(obj[prefixed]);

  // Try lowercase prefixed
  const prefixedLower = `@_${attrName.toLowerCase()}`;
  if (typeof obj[prefixedLower] === 'string')
    return obj[prefixedLower] as string;
  if (typeof obj[prefixedLower] === 'number')
    return String(obj[prefixedLower]);

  // Scan all keys case-insensitively
  const targetLower = attrName.toLowerCase();
  for (const key of Object.keys(obj)) {
    const cleanKey = key.startsWith('@_') ? key.slice(2) : key;
    if (cleanKey.toLowerCase() === targetLower) {
      const val = obj[key];
      if (typeof val === 'string') return val;
      if (typeof val === 'number') return String(val);
    }
  }

  return '';
}

function ensureArray(
  value: unknown
): Array<Record<string, unknown>> {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return [value as Record<string, unknown>];
}
