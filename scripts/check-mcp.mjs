// Run from a fresh clone with Node alone. No downloads or editor configuration.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { call } from '../mcp/library.mjs'
import { checkCatalog } from './catalog.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const server = join(root, 'mcp/riff-mcp.mjs')
const read = file => readFileSync(join(root, file), 'utf8')
const names = folder => readdirSync(join(root, folder)).filter(f => f.endsWith('.tsx')).map(f => f.slice(0, -4)).sort()
const catalog = JSON.parse(read('mcp/catalog.json'))
const reference = JSON.parse(read('mcp/reference.json'))
const components = names('native')
const screens = names('examples')
checkCatalog()
assert.deepEqual(catalog.map(item => item.name).sort(), components, 'Check mcp/catalog.json against native/')
assert.deepEqual(Object.keys(reference).sort(), components, 'Check mcp/reference.json against native/')

function run(args, input = '') {
  // Start outside the repository root, just as a client inside another app would.
  const child = spawnSync(process.execPath, [server, ...args], {
    input, cwd: dirname(root), encoding: 'utf8', timeout: 15000, maxBuffer: 2 * 1024 * 1024,
  })
  assert.equal(child.status, 0, child.stderr || String(child.error))
  assert.equal(child.stderr, '')
  return child.stdout.trim()
}

for (const client of ['cursor', 'antigravity', 'vscode']) {
  const config = JSON.parse(run(['--config', client]))
  const entry = { command: process.execPath, args: [server] }
  assert.deepEqual(config, client === 'vscode'
    ? { servers: { 'riff-ui': { type: 'stdio', ...entry } } }
    : { mcpServers: { 'riff-ui': entry } })
}

const version = '2026-07-28'
const meta = { 'io.modelcontextprotocol/protocolVersion': version }
const rpc = (id, method, params) => JSON.stringify({ jsonrpc: '2.0', id, method, params })
const tool = (id, name, args) => rpc(id, 'tools/call', { name, arguments: args })
const messages = [
  rpc(1, 'initialize', { protocolVersion: '2025-11-25' }),
  rpc(undefined, 'notifications/initialized'),
  rpc(2, 'ping'), rpc(3, 'tools/list'),
  rpc(4, 'server/discover', { _meta: meta }),
  rpc(5, 'tools/list', { _meta: meta }),
  rpc(6, 'server/discover', { _meta: { ...meta, 'io.modelcontextprotocol/protocolVersion': 'unknown' } }),
  tool(7, 'search_components', { query: 'вход через телеграм', limit: 1 }),
  tool(8, 'get_source', { name: 'GlassDock' }),
  tool(9, 'get_component', { name: 'Button' }),
  tool(10, 'list_resources'), tool(11, 'get_resource', { id: 'SupportChat' }),
  tool(12, 'get_source', { name: '../README' }), tool(13, 'get_resource', { id: '../package.json' }),
  tool(14, 'search_components', { limit: 51 }), tool(15, 'get_source', { name: 'Button', extra: 'unexpected' }),
  tool(16, 'get_component', {}), tool(17, 'list_resources', null),
  rpc(18, 'unknown'), '{', rpc(19, 'ping'),
]
const replies = run([], messages.join('\n') + '\n').split('\n').map(line => JSON.parse(line))
assert.equal(replies.length, messages.length - 1, 'Unexpected reply count or unsolicited stdout')
const entry = id => replies.find(message => message.id === id)
const text = id => entry(id).result.content[0].text
assert.equal(entry(1).result.protocolVersion, '2025-11-25')
assert.deepEqual(entry(2).result, {})
assert.deepEqual(entry(3).result.tools.map(tool => tool.name),
  ['search_components', 'get_component', 'get_source', 'list_resources', 'get_resource'])
assert(entry(3).result.tools.every(tool => tool.annotations.readOnlyHint && !tool.annotations.openWorldHint))
assert(entry(4).result.supportedVersions.includes(version))
assert.equal(entry(5).result.resultType, 'complete')
assert.equal(entry(6).error.code, -32022)
assert.equal(JSON.parse(text(7))[0].name, 'TelegramLoginButton')
assert.equal(text(8), read('native/GlassDock.tsx'))
assert(text(9).includes('## Props'))
assert.equal(text(11), read('examples/SupportChat.tsx'))
for (const id of [12, 13]) assert(entry(id).result.isError)
for (const id of [14, 15, 16, 17]) assert.equal(entry(id).error.code, -32602)
assert.equal(entry(18).error.code, -32601)
assert.equal(entry(null).error.code, -32700)
assert.deepEqual(entry(19).result, {})

const matches = args => JSON.parse(call('search_components', args).content[0].text)
for (const [query, expected] of Object.entries({
  'glass dock': 'GlassDock', 'GlassDock.tsx': 'GlassDock', 'тг бот': 'TelegramBotStart',
  'гугл плей': 'GooglePlayButton', 'telegram login': 'TelegramLoginButton',
})) assert.equal(matches({ query, limit: 1 })[0].name, expected)
assert.equal(matches({}).length, 12)
assert(matches({ category: 'Telegram' }).every(item => item.category === 'Telegram'))

for (const { name, category, description, ru } of catalog) {
  const file = 'native/' + name + '.tsx'
  const source = read(file)
  assert(description && ru && source.includes('// Category: ' + category + '\n'), name)
  assert.equal(call('get_source', { name }).content[0].text, source, file)
  const { usage, props } = reference[name]
  const docs = call('get_component', { name }).content[0].text
  assert(usage.includes("'./" + name + "'") && docs.includes(usage) && docs.includes(description), name)
  assert(props.length && props.every(row => row.length === 4 && row.every(Boolean)), name)
  assert(!/data:image|require\(.+\.(?:png|jpe?g|mp3)/i.test(docs), 'External media dependency in ' + name)
}

const list = JSON.parse(text(10))
assert.equal(new Set(list.map(item => item.id)).size, list.length)
assert.deepEqual(list.filter(item => item.file.endsWith('.tsx')).map(item => item.id).sort(), screens)
for (const { id, file } of list) {
  const response = call('get_resource', { id })
  assert.equal(response.isError, false, file)
  assert.equal(response.content[0].text, read(file), file)
}
for (const [, url] of read('docs/mcp.md').matchAll(/\]\(([^)]+)\)/g)) {
  if (url.startsWith('https://') || url.startsWith('#')) continue
  const path = resolve(root, 'docs', url.split('#')[0])
  assert(path.startsWith(root) && readdirSync(dirname(path)).some(f => join(dirname(path), f) === path), url)
}
console.log('Verified MCP over stdio, ' + components.length + ' components, ' + screens.length + ' screens and all local resources.')
