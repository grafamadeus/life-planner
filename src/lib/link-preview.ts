import type { LinkPreview } from "@/lib/data/types";

/** Адреса внутренних сетей не запрашиваем: сервер не должен ходить «к себе». */
function isPrivateHost(host: string) {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    h === "localhost" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    /^127\./.test(h) ||
    /^10\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    /^169\.254\./.test(h) ||
    /^0\./.test(h) ||
    h === "::1" ||
    /^f[cd]/.test(h) ||
    /^fe80/.test(h)
  );
}

export function normalizeUrl(raw: string): URL | null {
  const value = raw.trim();
  if (!value) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (!url.hostname.includes(".") || isPrivateHost(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

function decode(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
}

function meta(html: string, keys: string[]) {
  for (const key of keys) {
    const re = new RegExp(
      `<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`,
      "i",
    );
    const tag = html.match(re)?.[0];
    const content = tag?.match(/content=["']([^"']*)["']/i)?.[1];
    if (content) return decode(content);
  }
  return null;
}

/**
 * Достаёт заголовок, описание и картинку страницы (Open Graph).
 * Если сайт не ответил, возвращает ссылку только с доменом.
 */
export async function fetchLinkPreview(url: URL): Promise<LinkPreview> {
  const base: LinkPreview = {
    url: url.toString(),
    title: null,
    description: null,
    image: null,
    site: url.hostname.replace(/^www\./, ""),
  };

  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(5000),
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; LinkPreview/1.0)",
        accept: "text/html,application/xhtml+xml",
        "accept-language": "ru,en;q=0.8",
      },
    });
    const finalUrl = new URL(res.url || url.toString());
    if (isPrivateHost(finalUrl.hostname)) return base;
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) {
      return base;
    }

    // Читаем не больше 400 КБ: метатеги всегда в начале страницы.
    const reader = res.body?.getReader();
    let html = "";
    if (reader) {
      const decoder = new TextDecoder();
      while (html.length < 400_000) {
        const { done, value } = await reader.read();
        if (done) break;
        html += decoder.decode(value, { stream: true });
        if (html.includes("</head>")) break;
      }
      reader.cancel().catch(() => {});
    }

    const title =
      meta(html, ["og:title", "twitter:title"]) ??
      (html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]
        ? decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)![1])
        : null);
    const image = meta(html, ["og:image", "og:image:url", "twitter:image"]);
    let imageUrl: string | null = null;
    if (image) {
      try {
        const u = new URL(image, finalUrl);
        if (u.protocol === "https:" || u.protocol === "http:") imageUrl = u.toString();
      } catch {}
    }

    return {
      ...base,
      title: title?.slice(0, 200) ?? null,
      description: meta(html, ["og:description", "description", "twitter:description"])?.slice(0, 300) ?? null,
      image: imageUrl,
      site: meta(html, ["og:site_name"]) ?? base.site,
    };
  } catch {
    return base;
  }
}
