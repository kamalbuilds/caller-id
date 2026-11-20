import { readFileSync } from 'node:fs'
const html = readFileSync(process.argv[2], 'utf8')
const blocks = html.split('tgme_widget_message_wrap').slice(1)
const dec = s => s.replace(/<br\s*\/?>/g, ' | ').replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#036;/g, '$').replace(/&#33;/g, '!').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
for (const b of blocks) {
  const t = b.match(/tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/)?.[1]
  const d = b.match(/datetime="([^"]+)"/)?.[1]
  const p = b.match(/data-post="([^"]+)"/)?.[1]
  if (t) console.log(JSON.stringify({ post: p, at: d, text: dec(t).slice(0, 400) }))
}
