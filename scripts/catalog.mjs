import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
export const files = folder => readdirSync(resolve(root, folder)).filter(file => file.endsWith('.tsx')).sort()
export const read = path => readFileSync(resolve(root, path), 'utf8')
const count = (n, label, plural = label + 's') => n.toLocaleString('en-US') + ' ' + (n === 1 ? label : plural)

function catalogFiles() {
  const groups = new Map()
  const names = files('native')
  for (const file of names) {
    const category = read('native/' + file).match(/^\/\/ Category: (.+)$/m)?.[1]
    if (!category) throw new Error('Missing category in ' + file)
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push(file)
  }
  const categories = [...groups.keys()].sort()
  const categoryCount = count(groups.size, 'category', 'categories')
  const screenCount = count(files('examples').length, 'complete screen')
  const componentCount = count(names.length, 'TypeScript component')
  const heading = category => category.replace(' & ', ' and ')
  const slug = category => heading(category).toLowerCase().replaceAll(' ', '-')
  const listing = [
    '# Component index',
    '',
    count(names.length, 'standalone component') + ' in ' + categoryCount + '. Each file opens in this repository.',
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
  const lines = read('README.md').split('\n')
  const startMarker = '<!-- catalog:start -->'
  const endMarker = '<!-- catalog:end -->'
  const start = lines.indexOf(startMarker)
  const end = lines.indexOf(endMarker)
  if (start < 0 || end <= start || lines.lastIndexOf(startMarker) !== start || lines.lastIndexOf(endMarker) !== end) {
    throw new Error('Expected one catalog:start and catalog:end pair in README.md')
  }
  lines.splice(start + 1, end - start - 1,
    '**Riff UI** gives you [' + componentCount + '](CATALOG.md) across ' + categoryCount +
    ' and [' + screenCount + '](docs/screens.md) for React Native and Expo.')
  return { 'CATALOG.md': listing.join('\n'), 'README.md': lines.join('\n') }
}

export function checkCatalog() {
  for (const [file, contents] of Object.entries(catalogFiles())) {
    if (read(file) !== contents) throw new Error('Run npm run catalog to update ' + file)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [file, contents] of Object.entries(catalogFiles())) writeFileSync(resolve(root, file), contents)
}
