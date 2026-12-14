// Verify the public copy-in library without loading any component at runtime.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import ts from 'typescript'
import { catalog, files, read } from './catalog.mjs'

const license = read('LICENSE').trim()
const packages = new Set(['react', 'react-native'])
const components = new Set(files('native').map(file => file.slice(0, -4)))
const examples = files('examples')
assert(components.size && examples.length, 'Expected components and examples')

for (const folder of ['native', 'examples']) {
  for (const file of files(folder)) {
    const name = file.slice(0, -4)
    const path = folder + '/' + file
    const code = read(path)
    assert(code.startsWith('/*\n' + license + '\n*/'), 'Missing license in ' + path)
    assert(!/data:(?:audio|video|image\/jpe?g)/i.test(code), 'Unexpected demo media in ' + path)
    if (folder === 'native') {
      assert(code.includes('export function ' + name + '('), 'Missing named component in ' + path)
      assert(code.includes('export function Example('), 'Missing example in ' + path)
    } else {
      assert(code.includes('export default function ' + name + '('), 'Missing default export in ' + path)
    }
    const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX)
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement)) continue
      const dep = statement.moduleSpecifier.text
      if (packages.has(dep)) continue
      const part = dep.match(/^\.\.\/native\/(\w+)$/)?.[1]
      assert(folder === 'examples' && components.has(part), 'Unexpected import in ' + path + ' from ' + dep)
    }
  }
}

assert(read('CATALOG.md') === catalog(), 'Run npm run catalog to update CATALOG.md')
for (const file of ['README.md', 'CONTRIBUTING.md', 'SECURITY.md', 'NOTICES.md', 'CATALOG.md']) {
  for (const [, url] of read(file).matchAll(/\]\(([^)]+)\)/g)) {
    if (url.startsWith('https://') || url.startsWith('#')) continue
    assert(existsSync(url.split('#')[0]), 'Broken link in ' + file + ' to ' + url)
  }
}
console.log('Verified ' + components.size + ' components, ' + examples.length + ' examples and the local documentation links.')
