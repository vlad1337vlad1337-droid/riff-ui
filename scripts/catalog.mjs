import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const files = folder => readdirSync(folder).filter(file => file.endsWith('.tsx')).sort()
export const read = path => readFileSync(path, 'utf8')

export function catalog() {
  const groups = new Map()
  const names = files('native')
  for (const file of names) {
    const category = read('native/' + file).match(/^\/\/ Category: (.+)$/m)?.[1]
    if (!category) throw new Error('Missing category in ' + file)
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push(file)
  }
  const categories = [...groups.keys()].sort()
  const heading = category => category.replace(' & ', ' and ')
  const slug = category => heading(category).toLowerCase().replaceAll(' ', '-')
  const listing = [
    '# Component index',
    '',
    names.length.toLocaleString('en-US') + ' standalone components in ' + groups.size + ' categories. Each file opens in this repository.',
    '',
    '[Quick start](README.md#quick-start) · [Screens](README.md#screens) · [Interactive catalog](https://riffui.com/components/)',
    '',
    categories.map(category => '[' + category + '](#' + slug(category) + ')').join(' · '),
    '',
  ]
  for (const category of categories) {
    listing.push('## ' + heading(category), '')
    listing.push(groups.get(category).map(file => '[' + file.slice(0, -4) + '](native/' + file + ')').join(' · '), '')
  }
  return listing.join('\n')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeFileSync('CATALOG.md', catalog())
}
