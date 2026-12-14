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

// Category: Navigation
// https://riffui.com/components/file-tree/

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View, ScrollView } from 'react-native'
import type { ViewStyle } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fbfbfb' : '#171717',
    muted: dark ? '#bcbcc2' : '#656568',
    surface: dark ? '#202022' : '#fff',
    soft: dark ? '#333335' : '#f3f3f5',
    line: dark ? '#3d3d40' : '#e8e8eb',
  }
}

// Access the platform preference after mount so SSR and the first render match.
function useReducedMotion() {
  const [reduced, setReduced] = useState(true)
  useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener?: (name: string, fn: () => void) => void
        removeEventListener?: (name: string, fn: () => void) => void
      }
      const media = (globalThis as { matchMedia?: (query: string) => Media }).matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setReduced(media.matches)
      update()
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
    }
    let active = true
    const handle = (value: boolean) => { if (active) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', handle)
    AccessibilityInfo.isReduceMotionEnabled().then(handle, () => handle(true))
    return () => { active = false; sub.remove() }
  }, [])
  return reduced
}

function useReveal(key: string | number | boolean) {
  const reduced = useReducedMotion()
  const [amount] = useState(() => new Animated.Value(1))
  const prior = useRef(key)
  useEffect(() => {
    const changed = prior.current !== key
    prior.current = key
    if (reduced || !changed) {
      amount.setValue(1)
      return
    }
    amount.setValue(0)
    const anim = Animated.timing(amount, {
      toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    })
    anim.start()
    return () => anim.stop()
  }, [amount, key, reduced])
  return {
    opacity: amount.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
    transform: [{ translateY: amount.interpolate({ inputRange: [0, 1], outputRange: [5, 0] }) }],
  }
}

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

export type FileNode = { name: string; children?: readonly FileNode[] }

export type FileTreeProps = Theme & {
  files: readonly FileNode[]
  selected: string
  onSelect: (path: string) => void
  defaultOpen?: readonly string[]
}

export function FileTree({ files, selected, onSelect, defaultOpen = [], ...theme }: FileTreeProps) {
  const c = palette(theme)
  const [folders, setFolders] = useState(defaultOpen)
  const reveal = useReveal(selected)
  function branch(nodes: readonly FileNode[], base = '', depth = 0): ReactNode {
    return nodes.map(({ name, children }) => {
      const path = base + name
      const expanded = folders.includes(path)
      const active = selected === path
      function activate() {
        if (!children) return onSelect(path)
        setFolders(prev => prev.includes(path) ? prev.filter(p => p !== path) : [...prev, path])
      }
      return (
        <View key={path}>
          <Pressable role="button" aria-expanded={children ? expanded : undefined}
            aria-pressed={children ? undefined : active} accessibilityLabel={path}
            onPress={activate} style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
              minHeight: 44, outlineColor: c.ink, outlineOffset: -3, paddingLeft: 8 + Math.min(depth, 4) * 13, paddingRight: 8,
              backgroundColor: pressed || hovered || active ? c.soft : 'transparent', borderRadius: c.radius * 0.65,
              gap: 10, alignItems: 'center', flexDirection: 'row',
            })}>
            {children ? <>
              <View aria-hidden style={{
                width: 7, height: 7, borderTopWidth: 1.5, borderRightWidth: 1.5, borderColor: c.muted,
                transform: [{ rotate: expanded ? '135deg' : '45deg' }],
              }} />
              <View aria-hidden style={{ width: 19, height: 13, borderRadius: 3, backgroundColor: c.accent }}>
                <View style={{ width: 9, height: 6, marginTop: -3, borderRadius: 2, backgroundColor: c.accent }} />
              </View>
            </> : (
              <View aria-hidden style={{
                width: 14, height: 17, marginLeft: 14, gap: 3, borderWidth: 1.5, borderColor: c.muted, borderRadius: 3, padding: 2.5,
              }}>
                {[1, 2].map(n => <View key={n} style={{ height: 1, backgroundColor: c.muted }} />)}
              </View>
            )}
            <Text numberOfLines={1} ellipsizeMode="middle" style={{ flex: 1, color: c.ink, fontSize: 14, fontWeight: active || children ? '600' : '400' }}>{name}</Text>
            {active && <View style={{ width: 7, height: 7, borderRadius: 5, backgroundColor: c.accent }} />}
          </Pressable>
          {expanded && children && branch(children, path + '/', depth + 1)}
        </View>
      )
    })
  }
  return (
    <View style={[card(c), { gap: 6, padding: 10 }]}>
      <ScrollView tabIndex={0} style={{ maxHeight: 220, minHeight: Math.min(220, (files.length + files.reduce((total, item) => total + (item.children?.length ?? 0), 0)) * 44) }}
        showsVerticalScrollIndicator={false}>
        {branch(files)}
      </ScrollView>
      <Animated.Text aria-live="polite" numberOfLines={1} ellipsizeMode="middle" style={[reveal, { padding: 6, fontSize: 13, color: c.muted }]}>{selected}</Animated.Text>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [file, select] = useState('src/App.tsx')
  const files = [
    { name: 'src', children: [
      { name: 'ui', children: [{ name: 'Button.tsx' }, { name: 'Chip.tsx' }] },
      { name: 'App.tsx' }, { name: 'theme.ts' },
    ] },
    { name: 'README.md' },
  ]
  return <FileTree {...theme} files={files} defaultOpen={['src']} selected={file} onSelect={select} />
}
