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
// https://riffui.com/components/code-block/

import * as React from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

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

export type CodeBlockProps = Theme & {
  code: string
  filename?: string
  onCopy: (code: string) => boolean | Promise<boolean>
}

const tokens = /(\/\/.*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:const|let|var|function|if|else|type|async|await|import|from|export|return|true|false|null)\b|\b\d+(?:\.\d+)?\b)/g

function SourceLine({ line, dark }: { line: string; dark: boolean }) {
  return (
    <Text selectable style={[styles.mono, { color: dark ? '#f5f5f5' : '#1c1c1c' }]}>
      {line.split(tokens).map((token, i) => {
        if (i % 2 === 0) return token
        const color = token.startsWith('//') ? (dark ? '#bcbcbc' : '#656569')
          : /^['"]/.test(token) ? (dark ? '#80ddbc' : '#006343')
          : /^\d/.test(token) ? (dark ? '#ffc37d' : '#974100')
          : dark ? '#c6b6ff' : '#5841bf'
        return <Text key={i} style={{ color }}>{token}</Text>
      })}
    </Text>
  )
}

export function CodeBlock({ code, filename = 'Code', onCopy, ...theme }: CodeBlockProps) {
  const c = colors(theme)
  const [status, set] = React.useState<'Copy' | 'Copying' | 'Copied' | 'Select'>('Copy')
  const version = React.useRef(0)
  React.useEffect(() => {
    set('Copy')
    return () => { version.current += 1 }
  }, [code])
  React.useEffect(() => {
    if (status !== 'Copied') return
    const id = setTimeout(() => set('Copy'), 1800)
    return () => clearTimeout(id)
  }, [status])

  async function copy() {
    const current = ++version.current
    set('Copying')
    try {
      const result = await onCopy(code)
      if (current === version.current) set(result ? 'Copied' : 'Select')
    } catch {
      if (current === version.current) set('Select')
    }
  }

  return (
    <View style={[styles.panel, { backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line }]}>
      <View style={[styles.header, { borderColor: c.line }]}>
        <View style={[styles.dot, { backgroundColor: c.accent }]} />
        <Text style={[styles.filename, { color: c.ink }]} numberOfLines={1} ellipsizeMode="middle">{filename}</Text>
        <Pressable
          role="button" onPress={copy} disabled={status === 'Copying'}
          style={({ pressed }) => [styles.copy, { outlineColor: c.ink, outlineOffset: -3, opacity: pressed ? 0.6 : 1 }]}
        >
          <View style={[styles.badge, { borderRadius: Math.max(0, c.radius - 6), backgroundColor: c.soft }]}>
            <Text accessibilityLiveRegion="polite" style={{ fontSize: 13, fontWeight: '600', color: c.ink }}>{status}</Text>
          </View>
        </Pressable>
      </View>
      <ScrollView horizontal tabIndex={0} role="region" accessibilityLabel="Source code" contentContainerStyle={styles.lines}>
        {status === 'Select' ? (
          <Text selectable style={[styles.mono, { color: c.ink }]}>{code}</Text>
        ) : code.split(/\r?\n/).map((line, i) => (
          <View key={i} style={styles.row}>
            <Text aria-hidden style={[styles.mono, styles.index, { color: c.muted }]}>{i + 1}</Text>
            <SourceLine line={line} dark={c.dark} />
          </View>
        ))}
      </ScrollView>
      {status === 'Select' && (
        <Text role="status" style={{ padding: 12, paddingTop: 0, fontSize: 13, color: c.muted }}>
          Select the text to copy it manually.
        </Text>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  async function copy(text: string) {
    type Clipboard = { writeText: (text: string) => Promise<void> }
    const clipboard = (globalThis as { navigator?: { clipboard?: Clipboard } }).navigator?.clipboard
    if (!clipboard?.writeText) return false
    await clipboard.writeText(text)
    return true
  }
  return <CodeBlock {...theme} filename="sum.ts" onCopy={copy}
    code={'const a = 12\nconst b = 8\n\nexport const total = a + b'} />
}

const styles = StyleSheet.create({
  panel: { width: '100%', maxWidth: 312, borderWidth: 1, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 47, paddingLeft: 14, paddingRight: 7, borderBottomWidth: 1 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  filename: { flex: 1, fontSize: 14, fontWeight: '600', letterSpacing: -0.3 },
  copy: { minHeight: 44, minWidth: 76, justifyContent: 'center' },
  badge: { minWidth: 76, paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center' },
  lines: { flexDirection: 'column', paddingVertical: 14, paddingRight: 18 },
  row: { flexDirection: 'row', minHeight: 21 },
  mono: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 13, lineHeight: 21, paddingHorizontal: 12 },
  index: { minWidth: 25, paddingRight: 0, textAlign: 'right' },
})
