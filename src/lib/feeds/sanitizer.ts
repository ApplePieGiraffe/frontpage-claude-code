import sanitizeHtml from 'sanitize-html';

const ALLOWED_TAGS = [
  'p',
  'a',
  'img',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'pre',
  'code',
  'em',
  'strong',
  'br',
  'figure',
  'figcaption',
];

const ALLOWED_ATTRIBUTES: Record<string, string[]> = {
  a: ['href'],
  img: ['src', 'alt', 'width', 'height'],
};

/**
 * Sanitize HTML content from a feed, keeping only safe tags and attributes.
 * Optionally resolves relative URLs to absolute using the provided baseUrl.
 */
export function sanitizeContent(html: string, baseUrl?: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }

  const sanitized = sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: ALLOWED_ATTRIBUTES,
    transformTags: baseUrl
      ? {
          a: (tagName, attribs) => ({
            tagName,
            attribs: {
              ...attribs,
              href: resolveUrl(attribs.href, baseUrl),
            },
          }),
          img: (tagName, attribs) => ({
            tagName,
            attribs: {
              ...attribs,
              src: resolveUrl(attribs.src, baseUrl),
            },
          }),
        }
      : {},
  });

  return sanitized;
}

/**
 * Strip all HTML tags from content and truncate to maxLength characters.
 * Adds an ellipsis if the text is truncated.
 */
export function extractExcerpt(html: string, maxLength: number = 280): string {
  if (!html || typeof html !== 'string') {
    return '';
  }

  // Strip all HTML tags
  const text = sanitizeHtml(html, {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length <= maxLength) {
    return text;
  }

  // Truncate at the last word boundary before maxLength
  const truncated = text.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');

  if (lastSpace > maxLength * 0.7) {
    return truncated.slice(0, lastSpace) + '\u2026';
  }

  return truncated + '\u2026';
}

/**
 * Extract the first image URL found in HTML content.
 * Returns null if no image is found.
 */
export function extractImageUrl(html: string): string | null {
  if (!html || typeof html !== 'string') {
    return null;
  }

  // Match <img ... src="..." ...>
  const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["'][^>]*>/i);
  if (imgMatch && imgMatch[1]) {
    return imgMatch[1];
  }

  return null;
}

/**
 * Resolve a potentially relative URL against a base URL.
 * Returns the original URL if resolution fails.
 */
function resolveUrl(url: string | undefined, baseUrl: string): string {
  if (!url) return '';

  try {
    // Already absolute
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return new URL(url, baseUrl).href;
  } catch {
    return url;
  }
}
