// يستخرج رسومات الكلمات المذكورة في src/art.js إلى public/art.
// npm i --no-save @iconify-json/fluent-emoji-flat @iconify-json/circle-flags && node scripts/art.mjs
// رسومات own-* مرسومة لهذه اللعبة وتبقى كما هي.
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { WORD_ART } from '../src/art.js'

const from = createRequire(process.argv[2] ?? import.meta.url)
const load = (name) => JSON.parse(readFileSync(from.resolve(`@iconify-json/${name}/icons.json`)))
const emoji = load('fluent-emoji-flat')
const flags = load('circle-flags')
const out = new URL('../public/art/', import.meta.url)

for (const f of readdirSync(out)) if (f.endsWith('.svg') && !f.startsWith('own-')) rmSync(new URL(f, out))
for (const name of new Set(Object.values(WORD_ART).flat())) {
  if (name.startsWith('own-')) continue
  const [set, id] = name.startsWith('flag-') ? [flags, name.slice(5)] : [emoji, name]
  const icon = set.icons[id]
  if (!icon) throw new Error(`لا توجد رسمة باسم ${name}`)
  const [w, h] = [icon.width ?? set.width ?? 16, icon.height ?? set.height ?? 16]
  writeFileSync(new URL(`${name}.svg`, out), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${icon.body}</svg>\n`)
}
