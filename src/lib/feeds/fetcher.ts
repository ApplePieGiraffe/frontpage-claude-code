export interface FetchResult {
  body: string;
  etag: string | null;
  lastModified: string | null;
  notModified: boolean;
  url: string; // final URL after redirects
}

/**
 * Fetch a feed URL with conditional request support (ETag/Last-Modified),
 * a 10-second timeout via AbortController, and redirect following.
 */
export async function fetchFeed(
  url: string,
  etag?: string,
  lastModified?: string
): Promise<FetchResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10_000);

  try {
    const headers: Record<string, string> = {
      'User-Agent': 'Frontpage/1.0 (+https://frontpage.app; feed reader)',
      Accept:
        'application/rss+xml, application/atom+xml, application/xml, text/xml, */*;q=0.1',
    };

    if (etag) {
      headers['If-None-Match'] = etag;
    }
    if (lastModified) {
      headers['If-Modified-Since'] = lastModified;
    }

    const response = await fetch(url, {
      headers,
      signal: controller.signal,
      redirect: 'follow',
    });

    // 304 Not Modified — content hasn't changed
    if (response.status === 304) {
      return {
        body: '',
        etag: response.headers.get('etag'),
        lastModified: response.headers.get('last-modified'),
        notModified: true,
        url: response.url || url,
      };
    }

    if (!response.ok) {
      throw new Error(
        `Feed fetch failed: ${response.status} ${response.statusText}`
      );
    }

    const body = await response.text();

    return {
      body,
      etag: response.headers.get('etag'),
      lastModified: response.headers.get('last-modified'),
      notModified: false,
      url: response.url || url,
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(`Feed fetch timed out after 10 seconds: ${url}`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
