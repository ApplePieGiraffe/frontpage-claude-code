import { parseISO, parse, isValid } from 'date-fns';

/**
 * Normalize a date string from any common feed format into an ISO 8601 string.
 * Returns null if the date cannot be parsed.
 *
 * Handles: ISO 8601, RFC 822, RFC 2822, and common non-standard formats.
 */
export function normalizeDate(
  dateStr: string | null | undefined
): string | null {
  if (!dateStr || typeof dateStr !== 'string') {
    return null;
  }

  const trimmed = dateStr.trim();
  if (!trimmed) {
    return null;
  }

  // Try ISO 8601 first (most common in Atom feeds)
  const isoDate = parseISO(trimmed);
  if (isValid(isoDate)) {
    return isoDate.toISOString();
  }

  // Try built-in Date constructor — handles RFC 822 / RFC 2822 well
  const nativeDate = new Date(trimmed);
  if (isValid(nativeDate) && !isNaN(nativeDate.getTime())) {
    return nativeDate.toISOString();
  }

  // Try common non-standard formats with date-fns parse
  const formats = [
    // RFC 822 variants
    'EEE, dd MMM yyyy HH:mm:ss xx',
    'EEE, dd MMM yyyy HH:mm:ss xxxx',
    'EEE, dd MMM yyyy HH:mm:ss X',
    'EEE, d MMM yyyy HH:mm:ss xx',
    'EEE, d MMM yyyy HH:mm:ss xxxx',
    // Without timezone
    'EEE, dd MMM yyyy HH:mm:ss',
    'dd MMM yyyy HH:mm:ss',
    // Common date-only formats
    'yyyy-MM-dd',
    'MM/dd/yyyy',
    'dd/MM/yyyy',
    'yyyy/MM/dd',
    // Date-time without T separator
    'yyyy-MM-dd HH:mm:ss',
    'yyyy-MM-dd HH:mm:ssXXX',
    'yyyy-MM-dd HH:mm:ss xx',
    // Compact
    'yyyyMMdd',
  ];

  const referenceDate = new Date();

  for (const fmt of formats) {
    try {
      const parsed = parse(trimmed, fmt, referenceDate);
      if (isValid(parsed)) {
        return parsed.toISOString();
      }
    } catch {
      // Continue to next format
    }
  }

  return null;
}

/**
 * Decode common HTML/XML entities in text.
 * Handles named entities (&amp; &lt; &gt; &quot; &#39;/&apos;)
 * and numeric entities (&#NN; &#xHH;).
 */
export function decodeEntities(text: string): string {
  if (!text || typeof text !== 'string') {
    return text ?? '';
  }

  // Named entities
  let decoded = text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');

  // Decimal numeric entities: &#123;
  decoded = decoded.replace(/&#(\d+);/g, (_, code) =>
    String.fromCharCode(parseInt(code, 10))
  );

  // Hexadecimal numeric entities: &#x1A;
  decoded = decoded.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
    String.fromCharCode(parseInt(hex, 16))
  );

  return decoded;
}
