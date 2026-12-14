import { lstatSync, readFileSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSearch } from './search-index.mjs'

const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)))

// All paths originate in this file or the checked-in component catalog.
// A link in the checkout must never redirect a lookup to another file.
function read(file) {
  const path = join(root, file)
  if (realpathSync(path) !== path || !lstatSync(path).isFile()) throw Error('Unavailable file')
  return readFileSync(path, 'utf8')
}

const components = JSON.parse(read('mcp/catalog.json'))
const reference = JSON.parse(read('mcp/reference.json'))
const byName = new Map(components.map(item => [item.name, item]))
const search = createSearch(components)
const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[-_\s]/g, '')

const screens = {
  StudioDashboard: 'Overview',
  LedgerScreen: 'Cash flow',
  PipelineScreen: 'Sales pipeline',
  StudioMail: 'Inbox',
  SupportChat: 'Studio support',
  AgentReview: 'Review changes',
  DropShop: 'Studio essentials',
}
const resources = [
  { id: 'setup', title: 'Riff UI quick start', file: 'README.md' },
  { id: 'components', title: 'Integrating components', file: 'docs/components.md' },
  { id: 'screens', title: 'Screen dependencies and layout', file: 'docs/screens.md' },
  { id: 'notices', title: 'Code and artwork', file: 'NOTICES.md' },
  { id: 'mcp', title: 'Local MCP setup', file: 'docs/mcp.md' },
  ...Object.entries(screens).map(([id, title]) => ({ id, title, file: 'examples/' + id + '.tsx' })),
]

function find({ query = '', category = '', limit = 12 }) {
  const hits = query.trim() ? search(query).map(({ item }) => item) : components
  const filter = normalize(category)
  return hits.filter(item => !filter || normalize(item.category) === filter)
    .slice(0, limit).map(({ name, category, description }) => ({ name, category, description }))
}

function describe({ name, description, category }) {
  const { usage, props } = reference[name]
  const lines = [
    '# ' + name + ' for React Native', '', description, '',
    category + ' · native/' + name + '.tsx · React and React Native · MIT', '',
    '## Usage', '',
    'Copy the file next to your screen and preserve its license header.', '',
    '```tsx', usage, '```', '',
    '## Props', '',
    ...props.map(([key, kind, type, note]) => '- `' + key + '` (' + kind + ') `' + type + '` — ' + note),
    '', '## Standalone example', '',
    '```tsx', "import { Example as " + name + "Demo } from './" + name + "'",
    '', 'export default function MyScreen() {', '  return <' + name + 'Demo />', '}', '```', '',
  ]
  if (['AppStoreButton', 'StoreChooser', 'GooglePlayButton', 'MicrosoftSignIn', 'SocialAuthButton'].includes(name)) {
    lines.push('Read the notices resource before adding provider artwork. This checkout uses fallbacks for some marks.')
  }
  if (name === 'ImageCard') lines.push('Pass your own image through the optional source prop.')
  return lines.join('\n')
}

const response = (text, isError = false) => ({ content: [{ type: 'text', text }], isError })

// Inputs have already passed the protocol schema. Only allow-listed entries
// can select files. Never import or evaluate a TSX file.
export function call(name, args) {
  try {
    if (name === 'search_components') return response(JSON.stringify(find(args)))
    if (name === 'list_resources') return response(JSON.stringify(resources))
    if (name === 'get_resource') {
      const match = resources.find(item => item.id === args.id)
      return match ? response(read(match.file)) : response('Unknown resource. Try list_resources.', true)
    }
    const item = byName.get(args.name)
    if (!item || !/^[A-Z][A-Za-z0-9]*$/.test(item.name)) {
      return response('Unknown component. Try search_components.', true)
    }
    if (name === 'get_source') return response(read('native/' + item.name + '.tsx'))
    if (name === 'get_component') return response(describe(item))
    return response('Unknown tool.', true)
  } catch {
    return response('Resource unavailable. Check that the repository is complete.', true)
  }
}
