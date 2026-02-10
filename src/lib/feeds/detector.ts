export type FeedFormat = 'rss2' | 'atom' | 'rss1' | 'unknown';

/**
 * Detect the feed format from an XML string by inspecting the root element.
 *
 * Supported formats:
 *  - RSS 2.0: root element `<rss`
 *  - Atom: root element `<feed` with xmlns="http://www.w3.org/2005/Atom"
 *  - RSS 1.0 / RDF: root element `<rdf:RDF` or `<RDF`
 */
export function detectFormat(xml: string): FeedFormat {
  // Strip XML declaration and leading whitespace for reliable detection
  const trimmed = xml.replace(/^\s*<\?xml[^?]*\?>\s*/i, '').trimStart();

  // RSS 2.0: starts with <rss
  if (/^<rss[\s>]/i.test(trimmed)) {
    return 'rss2';
  }

  // Atom: starts with <feed and contains the Atom namespace
  if (/^<feed[\s>]/i.test(trimmed)) {
    // Verify Atom namespace in the opening tag
    const feedTagMatch = trimmed.match(/^<feed[^>]*>/i);
    if (
      feedTagMatch &&
      feedTagMatch[0].includes('http://www.w3.org/2005/Atom')
    ) {
      return 'atom';
    }
    // Even without explicit namespace, a <feed> root is almost certainly Atom
    return 'atom';
  }

  // RSS 1.0 / RDF: starts with <rdf:RDF or <RDF
  if (/^<rdf:RDF[\s>]/i.test(trimmed) || /^<RDF[\s>]/i.test(trimmed)) {
    return 'rss1';
  }

  return 'unknown';
}
