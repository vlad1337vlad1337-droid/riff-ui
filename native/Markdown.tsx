/*
MIT License

Copyright (c) 2026 Riff UI contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

// Category: AI
// https://riffui.com/components/markdown/

import * as React from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function colors({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fafafa' : '#171717',
    muted: dark ? '#bcbcbc' : '#636367',
    surface: dark ? '#202020' : '#fff',
    soft: dark ? '#363639' : '#f1f1f3',
    line: dark ? '#424245' : '#e5e5e7',
  }
}

export type MarkdownProps = Theme & {
  source: string
}

type Block = { type: 'text' | 'code'; body: string }

function parse(source: string) {
  const blocks: Block[] = []
  const buffer: string[] = []
  let fenced = false
  for (const line of source.split(/\r?\n/)) {
    if (line.trimStart().startsWith('```')) {
      if (fenced) {
        blocks.push({ type: 'code', body: buffer.join('\n') })
        buffer.length = 0
      }
      fenced = !fenced
    } else if (fenced) buffer.push(line)
    else if (line.trim()) blocks.push({ type: 'text', body: line })
  }
  if (fenced) blocks.push({ type: 'code', body: buffer.join('\n') })
  return blocks
}

function Inline({ body, color }: { body: string; color: string }) {
  return (
    <>
      {body.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
        if (i % 2 === 0) return part
        if (part.startsWith('`')) return (
          <Text key={i} style={[styles.mono, { backgroundColor: color }]}>{part.slice(1, -1)}</Text>
        )
        return <Text key={i} style={{ fontWeight: '700' }}>{part.slice(2, -2)}</Text>
      })}
    </>
  )
}

// All strings stay inside Text nodes. No HTML, remote embeds or link actions.
export function Markdown({ source, ...theme }: MarkdownProps) {
  const c = colors(theme)
  const blocks = React.useMemo(() => parse(source), [source])
  return (
    <View style={{ width: '100%', gap: 8 }}>
      {blocks.map(({ type, body }, i) => {
        if (type === 'code') return (
          <View key={i} style={{ backgroundColor: c.soft, borderRadius: c.radius, padding: 12 }}>
            <Text selectable style={[styles.mono, { color: c.ink }]}>{body}</Text>
          </View>
        )
        const title = body.match(/^(#{1,3})\s+(.+)$/)
        if (title) {
          const size = 25 - 2 * title[1]!.length
          return (
            <Text key={i} selectable style={[styles.heading, { color: c.ink, fontSize: size }]}>
              <Inline body={title[2]!} color={c.soft} />
            </Text>
          )
        }
        const item = body.match(/^\s*([-*+]|\d+\.)\s+(.+)$/)
        return (
          <View key={i} style={styles.row}>
            {item && (/^\d/.test(item[1]!) ? (
              <Text style={[styles.line, { color: c.muted }]}>{item[1]}</Text>
            ) : <View style={[styles.bullet, { backgroundColor: c.accent }]} />)}
            <Text selectable style={[styles.line, { color: c.ink, flexShrink: 1 }]}>
              <Inline body={item ? item[2]! : body} color={c.soft} />
            </Text>
          </View>
        )
      })}
    </View>
  )
}

const note = '## Release notes\n- **Fixed** the tab order\n- Added `dark` mode\n\n```ts\nconst dark = true\n```'

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [raw, setRaw] = React.useState(false)
  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line }]}>
      <View style={{ minHeight: 154, justifyContent: 'center' }}>
        {raw ? <Text selectable style={[styles.mono, { color: c.ink }]}>{note}</Text> : <Markdown {...theme} source={note} />}
      </View>
      <Pressable role="button" aria-pressed={raw} onPress={() => setRaw(!raw)} style={({ pressed }) => [styles.toggle, { opacity: pressed ? 0.7 : 1, borderRadius: c.radius }]}>
        <Text style={{ color: c.muted, fontWeight: '600', fontSize: 14 }}>{raw ? 'Preview' : 'View source'}</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 290, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4, borderWidth: 1, gap: 7 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  mono: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 13, lineHeight: 19 },
  heading: { fontWeight: '700', letterSpacing: -0.6, marginBottom: 3 },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 8 },
  line: { fontSize: 14, lineHeight: 21 },
  toggle: { minHeight: 44, justifyContent: 'center', alignItems: 'flex-start' },
})
