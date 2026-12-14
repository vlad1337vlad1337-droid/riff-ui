#!/usr/bin/env node
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { call } from './library.mjs'

const serverInfo = { name: 'riff-ui', version: '1.0.0' }
const capabilities = { tools: { listChanged: false } }
const modern = '2026-07-28'
const legacy = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
const supported = [modern, ...legacy]
const schema = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false })
const string = { type: 'string', maxLength: 300 }
const name = { ...string, description: 'Exact case-sensitive name from search_components.' }
const tools = [
  ['search_components', 'Rank React Native components by name, category or use case. Start here.', schema({
    query: string, category: string, limit: { type: 'integer', minimum: 1, maximum: 50, default: 12 },
  })],
  ['get_component', 'Read usage, props, dependencies and an example for one component.', schema({ name }, ['name'])],
  ['get_source', 'Read the complete TSX file with its MIT notice from native/.', schema({ name }, ['name'])],
  ['list_resources', 'List local guides and complete screens from examples/.', schema({})],
  ['get_resource', 'Read a guide or a complete screen by its resource ID.', schema({ id: string }, ['id'])],
].map(([name, description, inputSchema]) => ({
  name, description, inputSchema,
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
}))

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)

function valid(schema, args) {
  if (!object(args) || schema.required.some(key => !Object.hasOwn(args, key))) return false
  return Object.entries(args).every(([key, value]) => {
    if (!Object.hasOwn(schema.properties, key)) return false
    const rule = schema.properties[key]
    return rule.type === 'integer'
      ? Number.isInteger(value) && value >= rule.minimum && value <= rule.maximum
      : typeof value === 'string' && value.length <= rule.maxLength
  })
}

function reply(line) {
  let id = null
  const error = (code, message, data) => ({ jsonrpc: '2.0', id, error: { code, message, data } })
  let msg
  try { msg = JSON.parse(line) } catch { return error(-32700, 'Parse error') }
  if (!object(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return error(-32600, 'Invalid request')
  }
  if (!Object.hasOwn(msg, 'id')) return // Notifications never receive a response.
  if (typeof msg.id !== 'string' && !Number.isSafeInteger(msg.id)) return error(-32600, 'Invalid ID')
  id = msg.id
  const { method, params = {} } = msg
  if (!object(params)) return error(-32602, 'Invalid parameters')
  const requested = params._meta?.['io.modelcontextprotocol/protocolVersion']
  if (requested !== undefined && requested !== modern) {
    return error(-32022, 'Unsupported protocol version', { supported, requested })
  }
  const stateless = requested === modern || method === 'server/discover'
  const result = value => ({
    jsonrpc: '2.0', id,
    result: stateless ? { resultType: 'complete', _meta: { 'io.modelcontextprotocol/serverInfo': serverInfo }, ...value } : value,
  })
  switch (method) {
    case 'server/discover':
      return result({ supportedVersions: supported, capabilities })
    case 'initialize':
      return result({
        protocolVersion: legacy.includes(params.protocolVersion) ? params.protocolVersion : legacy[0],
        capabilities, serverInfo,
      })
    case 'ping': return result({})
    case 'tools/list': return result({ tools })
    case 'tools/call': {
      const tool = tools.find(item => item.name === params.name)
      const args = params.arguments === undefined ? {} : params.arguments
      if (!tool || !valid(tool.inputSchema, args)) return error(-32602, 'Invalid tool or arguments')
      return result(call(tool.name, args))
    }
    default: return error(-32601, 'Method not found')
  }
}

// JSON-RPC is newline-delimited. Bound partial input and wait for stdout if a
// client asks for many source files faster than it can consume them.
async function serve() {
  const max = 1024 * 1024
  let pending = '', oversized = false
  process.stdin.setEncoding('utf8')
  for await (const chunk of process.stdin) {
    let start = 0
    while (start < chunk.length) {
      const end = chunk.indexOf('\n', start)
      const part = chunk.slice(start, end === -1 ? undefined : end)
      if (pending.length + part.length > max) oversized = true
      if (!oversized) pending += part
      if (end === -1) break
      const response = oversized ? reply('') : reply(pending)
      pending = ''
      oversized = false
      if (response && !process.stdout.write(JSON.stringify(response) + '\n')) await once(process.stdout, 'drain')
      start = end + 1
    }
  }
  if (pending.trim() && !oversized) {
    const response = reply(pending)
    if (response) process.stdout.write(JSON.stringify(response) + '\n')
  }
}

function printConfig(client) {
  const entry = { command: process.execPath, args: [fileURLToPath(import.meta.url)] }
  const config = client === 'vscode'
    ? { servers: { 'riff-ui': { type: 'stdio', ...entry } } }
    : { mcpServers: { 'riff-ui': entry } }
  console.log(JSON.stringify(config, null, 2))
}

const [mode, client] = process.argv.slice(2)
if (!mode) {
  await serve()
} else if (mode === '--config' && ['cursor', 'antigravity', 'vscode'].includes(client)) {
  printConfig(client)
} else {
  console.error('Usage: node mcp/riff-mcp.mjs [--config cursor|antigravity|vscode]')
  if (mode !== '--help') process.exitCode = 1
}
