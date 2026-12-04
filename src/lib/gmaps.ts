export interface ResolvedGoogleMapsPlace {
  title: string;
  thumbnailUrl: string | null;
  placeAddress: string | null;
  placeMeta: string | null;
  resolvedUrl: string;
}

function decodeHtmlEntities(str: string): string {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function extractOgTags(html: string): {
  ogTitle: string;
  ogImage: string;
  ogDesc: string;
} {
  const ogTitle = decodeHtmlEntities(
    html.match(/property="og:title"\s+content="([^"]+)"/i)?.[1] ||
      html.match(/content="([^"]+)"\s+property="og:title"/i)?.[1] ||
      html.match(/itemprop="name"\s+content="([^"]+)"/i)?.[1] ||
      html.match(/content="([^"]+)"\s+itemprop="name"/i)?.[1] ||
      ''
  ).trim();

  const ogImage = decodeHtmlEntities(
    html.match(/property="og:image"\s+content="([^"]+)"/i)?.[1] ||
      html.match(/content="([^"]+)"\s+property="og:image"/i)?.[1] ||
      html.match(/itemprop="image"\s+content="([^"]+)"/i)?.[1] ||
      html.match(/content="([^"]+)"\s+itemprop="image"/i)?.[1] ||
      ''
  ).trim();

  const ogDesc = decodeHtmlEntities(
    html.match(/property="og:description"\s+content="([^"]+)"/i)?.[1] ||
      html.match(/content="([^"]+)"\s+property="og:description"/i)?.[1] ||
      ''
  ).trim();

  return { ogTitle, ogImage, ogDesc };
}

function extractNameFromUrl(urlStr: string): string {
  try {
    const u = new URL(urlStr);
    const placeMatch = u.pathname.match(/\/maps\/place\/([^/]+)/i);
    if (placeMatch && placeMatch[1]) {
      return decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
    }
    const searchMatch = u.pathname.match(/\/maps\/search\/([^/]+)/i);
    if (searchMatch && searchMatch[1]) {
      return decodeURIComponent(searchMatch[1].replace(/\+/g, ' ')).trim();
    }
    const q = u.searchParams.get('q') || u.searchParams.get('query');
    if (q) {
      return q.replace(/\+/g, ' ').trim();
    }
  } catch {
    // ignore URL parse error
  }
  return '';
}

function isGenericMapTitle(title: string): boolean {
  if (!title) return true;
  const lower = title.toLowerCase().trim();
  return (
    lower === 'google maps' ||
    lower === 'maps' ||
    lower.startsWith('find local businesses')
  );
}

function isGenericDescription(desc: string): boolean {
  if (!desc) return true;
  const lower = desc.toLowerCase().trim();
  return (
    lower.includes('find local businesses') ||
    lower.includes('mencari bisnis lokal') ||
    lower.includes('view maps and get driving directions')
  );
}

export async function resolveGoogleMapsPlace(
  rawUrl: string
): Promise<ResolvedGoogleMapsPlace> {
  const trimmedUrl = rawUrl.trim();
  let resolvedUrl = trimmedUrl;
  let ogTitle = '';
  let ogImage = '';
  let ogDesc = '';

  const fallbackNameFromInput = extractNameFromUrl(trimmedUrl);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);

    // Ensure hl=en on standard google.com/maps links so metadata is in English
    let fetchTargetUrl = trimmedUrl;
    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.hostname.includes('google.') && !parsed.searchParams.has('hl')) {
        parsed.searchParams.set('hl', 'en');
        fetchTargetUrl = parsed.toString();
      }
    } catch {
      // ignore
    }

    const res1 = await fetch(fetchTargetUrl, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'facebookexternalhit/1.1',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    clearTimeout(timeout);

    resolvedUrl = res1.url || trimmedUrl;
    const html1 = await res1.text();
    const parsed1 = extractOgTags(html1);
    ogTitle = parsed1.ogTitle;
    ogImage = parsed1.ogImage;
    ogDesc = parsed1.ogDesc;
  } catch (err) {
    console.warn('Direct Google Maps fetch warning:', err);
  }

  const nameFromResolvedUrl =
    extractNameFromUrl(resolvedUrl) || fallbackNameFromInput;
  const hasRealPhoto =
    Boolean(ogImage) &&
    (ogImage.includes('googleusercontent.com') ||
      ogImage.includes('ggpht.com'));

  // Step 2: If we didn't get a specific place title or real place photo, look up the ftid via tbm=map
  const searchCandidate = !isGenericMapTitle(ogTitle)
    ? ogTitle.split(' · ')[0].trim()
    : nameFromResolvedUrl;

  if ((isGenericMapTitle(ogTitle) || !hasRealPhoto) && searchCandidate) {
    try {
      const controller2 = new AbortController();
      const timeout2 = setTimeout(() => controller2.abort(), 6500);

      const tbmUrl = `https://www.google.com/search?tbm=map&authuser=0&hl=en&q=${encodeURIComponent(
        searchCandidate
      )}`;
      const tbmRes = await fetch(tbmUrl, {
        signal: controller2.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      const tbmText = await tbmRes.text();
      clearTimeout(timeout2);

      const ftidMatch = tbmText.match(/0x[0-9a-f]+:0x[0-9a-f]+/i);
      if (ftidMatch) {
        const controller3 = new AbortController();
        const timeout3 = setTimeout(() => controller3.abort(), 6500);

        const placeUrl = `https://www.google.com/maps/place/${encodeURIComponent(
          searchCandidate
        )}/data=!4m2!3m1!1s${ftidMatch[0]}?hl=en`;
        const res2 = await fetch(placeUrl, {
          signal: controller3.signal,
          headers: {
            'User-Agent': 'facebookexternalhit/1.1',
            'Accept-Language': 'en-US,en;q=0.9',
          },
        });
        const html2 = await res2.text();
        clearTimeout(timeout3);

        const parsed2 = extractOgTags(html2);
        if (!isGenericMapTitle(parsed2.ogTitle)) {
          ogTitle = parsed2.ogTitle;
        }
        if (parsed2.ogImage && !parsed2.ogImage.includes('center=0.0%2C0.0')) {
          ogImage = parsed2.ogImage;
        }
        if (parsed2.ogDesc && !isGenericDescription(parsed2.ogDesc)) {
          ogDesc = parsed2.ogDesc;
        }
      }
    } catch (err) {
      console.warn('Fallback tbm=map lookup warning:', err);
    }
  }

  let title = '';
  let placeAddress: string | null = null;

  if (!isGenericMapTitle(ogTitle)) {
    const parts = ogTitle.split(' · ');
    title = parts[0].trim();
    if (parts.length > 1) {
      placeAddress = parts.slice(1).join(' · ').trim();
    }
  } else if (nameFromResolvedUrl) {
    title = nameFromResolvedUrl;
  } else {
    title = 'Google Maps Location';
  }

  const placeMeta =
    ogDesc && !isGenericDescription(ogDesc) ? ogDesc : null;

  const validThumbnail =
    ogImage && !ogImage.includes('center=0.0%2C0.0') ? ogImage : null;

  return {
    title,
    thumbnailUrl: validThumbnail,
    placeAddress,
    placeMeta,
    resolvedUrl: trimmedUrl,
  };
}
