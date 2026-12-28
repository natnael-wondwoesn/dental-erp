import { readFileSync } from 'node:fs'
import path from 'node:path'

const TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' }

/**
 * A printable emailed as an attachment is opened away from the clinic's site, so its /assets/ images (logo,
 * stamp, watermark) would not load. Embed them in the document itself. Only plain file names in public/assets
 * are read, so no other path can be pulled in.
 */
export function inlineClinicAssets(html: string): string {
  return html.replace(
    /(src|href)="\/assets\/([\w.-]+\.(png|jpe?g))"/gi,
    (match, attr: string, name: string, ext: string) => {
      try {
        const bytes = readFileSync(path.join(process.cwd(), 'public', 'assets', name))
        return `${attr}="data:${TYPES[ext.toLowerCase()]};base64,${bytes.toString('base64')}"`
      } catch {
        return match
      }
    }
  )
}
