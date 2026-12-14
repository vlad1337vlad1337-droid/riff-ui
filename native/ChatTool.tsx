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
// https://riffui.com/components/chat-tool/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius,
    text: dark ? '#f6f6f7' : '#171719',
    muted: dark ? '#c1c1c5' : '#606067',
    line: dark ? '#4a4a50' : '#dddddf',
    input: dark ? '#898991' : '#88888e',
    focus: dark ? '#d2d2d7' : '#46464a',
    surface: dark ? '#252527' : '#fff',
    soft: dark ? '#343438' : '#f1f1f3',
    danger: dark ? '#ffa8a2' : '#ad2921',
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
      // Defer OS preference changes so a page with many mounted previews can update safely.
      let timer: ReturnType<typeof setTimeout> | undefined
      const changed = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = setTimeout(update, 0)
      }
      media.addEventListener?.('change', changed)
      return () => { if (timer !== undefined) clearTimeout(timer); media.removeEventListener?.('change', changed) }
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
  const [progress] = useState(() => new Animated.Value(1))
  const previous = useRef(key)
  useEffect(() => {
    const changed = key !== previous.current
    previous.current = key
    if (!changed || reduced) return progress.setValue(1)
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 180, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [key, progress, reduced])
  return {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
  }
}

// Measure the natural height before expanding and keep the content mounted until collapse finishes.
function Details({ open, children }: { open: boolean; children: React.ReactNode }) {
  const reduced = useReducedMotion()
  const [mounted, mount] = useState(open)
  const [size, measure] = useState(0)
  const [height] = useState(() => new Animated.Value(0))
  const first = useRef(open)
  useEffect(() => {
    if (open && !mounted) { mount(true); return }
    const target = open ? size : 0
    if (reduced || first.current) {
      height.setValue(target)
      if (size || !open) first.current = false
      if (!open) mount(false)
      return
    }
    const anim = Animated.timing(height, {
      toValue: target, duration: open ? 205 : 145, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    anim.start(({ finished }) => { if (!open && finished) mount(false) })
    return () => anim.stop()
  }, [height, mounted, open, reduced, size])
  if (!mounted) return null
  return (
    <Animated.View aria-hidden={!open} pointerEvents={open ? 'auto' : 'none'}
      style={{ overflow: 'hidden', height: first.current && open ? undefined : height }}>
      <View onLayout={e => measure(Math.ceil(e.nativeEvent.layout.height))} style={{ flexShrink: 0 }}>
        {children}
      </View>
    </Animated.View>
  )
}

export type ToolStatus = 'ready' | 'running' | 'done' | 'error'

export type ChatToolProps = Theme & {
  name: string
  status: ToolStatus
  input: string
  output?: string
  onRun?: () => void
}

export function ChatTool({ name, status, input, output, onRun, ...theme }: ChatToolProps) {
  const c = palette(theme)
  const [open, toggle] = useState(false)
  const reveal = useReveal(status)
  const labels = { ready: 'Ready', running: 'Running', done: 'Done', error: 'Error' }
  const action = status === 'error' ? 'Retry' : status === 'done' ? 'Run again' : 'Run'
  return (
    <View style={[s.card, {
      backgroundColor: c.surface, borderColor: c.line, borderRadius: c.radius, gap: 0,
    }]}>
      <Pressable role="button" aria-expanded={open} onPress={() => toggle(v => !v)}
        style={[s.row, { minHeight: 44, gap: 8 }]}
      >
        <View aria-hidden style={[s.tool, { backgroundColor: c.soft, borderRadius: Math.min(10, c.radius) }]}>
          <View style={[s.arrow, { borderColor: c.text, transform: [{ rotate: '45deg' }] }]} />
          <View style={[s.dash, { backgroundColor: c.text }]} />
        </View>
        <Text style={[s.label, s.fill, { color: c.text }]}>{name}</Text>
        <View style={[s.dot, { backgroundColor: status === 'error' ? c.danger : c.accent }]} />
        <Text accessibilityLiveRegion="polite" style={[s.tiny, { color: c.muted }]}>{labels[status]}</Text>
        <View style={[s.arrow, { borderColor: c.muted, transform: [{ rotate: open ? '-45deg' : '135deg' }] }]} />
      </Pressable>
      <Details open={open}>
        <View style={{ gap: 6, paddingVertical: 8 }}>
          <Text style={[s.tiny, { color: c.muted }]}>Input</Text>
          <Text selectable style={[s.small, { color: c.text }]}>{input}</Text>
        </View>
      </Details>
      {onRun || output ? (
        <Animated.Text selectable style={[s.value, reveal, { color: status === 'error' ? c.danger : c.text }]}>
          {status === 'running' ? 'Working…' : output || 'Run to see the result'}
        </Animated.Text>
      ) : null}
      {onRun && (
        <Pressable
          role="button" disabled={status === 'running'} onPress={onRun}
          style={({ pressed }) => [s.center, {
            minHeight: 44, borderRadius: c.radius, backgroundColor: c.soft,
            marginTop: 6, opacity: pressed ? 0.6 : 1,
          }]}
        >
          <Text style={[s.label, { color: c.text }]}>{status === 'running' ? 'Running…' : action}</Text>
        </Pressable>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [output, setOutput] = useState('')
  const [running, setRunning] = useState(false)
  const input = 'Meet at the main entrance after the review.'
  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => {
      setOutput(input.split(/\s+/).length + ' words')
      setRunning(false)
    }, 600)
    return () => clearTimeout(timer)
  }, [running])
  return (
    <ChatTool
      {...theme}
      name="Word count"
      input={input}
      status={running ? 'running' : output ? 'done' : 'ready'}
      output={running ? '' : output}
      onRun={() => setRunning(true)}
    />
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  value: { fontSize: 15, fontWeight: '500', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
  dot: { width: 6, height: 6, borderRadius: 4 },
  tool: { width: 32, height: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  dash: { width: 7, height: 2, borderRadius: 2, marginTop: 8 },
})
