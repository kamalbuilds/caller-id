// Parse Telegram channel preview pages (https://t.me/s/<handle>) into Post records.
import type { Post } from './types.ts'

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '\u2013',
  mdash: '\u2014',
  hellip: '\u2026',
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201C',
  rdquo: '\u201D',
}

// Decode numeric (decimal + hex) and the common named HTML entities. &amp; is
// resolved last so doubly-encoded sequences collapse correctly.
function decodeEntities(s: string): string {
  let out = s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => safeCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => safeCodePoint(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (whole, name: string) => {
      const key = name.toLowerCase()
      if (key === 'amp') return whole // handled in the final pass below
      return NAMED_ENTITIES[key] ?? whole
    })
    .replace(/&amp;/g, '&')
  return out
}

function safeCodePoint(n: number): string {
  if (!Number.isFinite(n) || n < 0 || n > 0x10ffff) return ''
  try {
    return String.fromCodePoint(n)
  } catch {
    return ''
  }
}

// Turn a message_text HTML fragment into plain text: <br> becomes ' | ', all
// other tags are dropped, then entities are decoded.
function htmlToText(fragment: string): string {
  const withBreaks = fragment.replace(/<br\s*\/?>/gi, ' | ')
  const stripped = withBreaks.replace(/<[^>]+>/g, '')
  return decodeEntities(stripped).replace(/\u00a0/g, ' ').trim()
}

// Extract every post on a t.me/s page. Each message carries a data-post
// "handle/num" attribute, a <time datetime=...> and a div.tgme_widget_message_text.
export function parsePosts(html: string): Post[] {
  const posts: Post[] = []
  const marker = /data-post="([^"/]+)\/(\d+)"/g
  const marks: { handle: string; num: number; index: number }[] = []
  let m: RegExpExecArray | null
  while ((m = marker.exec(html)) !== null) {
    marks.push({ handle: m[1], num: Number(m[2]), index: m.index })
  }
  for (let i = 0; i < marks.length; i++) {
    const start = marks[i].index
    const end = i + 1 < marks.length ? marks[i + 1].index : html.length
    const segment = html.slice(start, end)
    const time = segment.match(/<time[^>]*datetime="([^"]+)"/i)
    if (!time) continue
    const postedAt = new Date(time[1]).toISOString()
    const textMatch = segment.match(/tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/i)
    const text = textMatch ? htmlToText(textMatch[1]) : ''
    const { handle, num } = marks[i]
    posts.push({ id: `${handle}/${num}`, handle, num, postedAt, text })
  }
  return posts
}

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

// Fetch one page of a public channel preview. `before` paginates backwards.
export async function fetchChannelPage(handle: string, before?: number): Promise<Post[]> {
  const url =
    before != null
      ? `https://t.me/s/${handle}?before=${before}`
      : `https://t.me/s/${handle}`
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  })
  if (!res.ok) throw new Error(`t.me/s/${handle} returned HTTP ${res.status}`)
  const html = await res.text()
  return parsePosts(html)
}
