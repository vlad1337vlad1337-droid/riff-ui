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
// https://riffui.com/components/chain-of-thought/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

function inkOn(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(true)
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener?: (name: string, fn: () => void) => void
        removeEventListener?: (name: string, fn: () => void) => void
      }
      const media = (globalThis as { matchMedia?: (query: string) => Media })
        .matchMedia?.('(prefers-reduced-motion: reduce)')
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
    let live = true
    const update = (value: boolean) => { if (live) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    return () => { live = false; sub.remove() }
  }, [])
  return reduced
}

// Measure the natural height before expanding and keep the content mounted until collapse finishes.
function Details({ open, children }: { open: boolean; children: React.ReactNode }) {
  const reduced = useReducedMotion()
  const [mounted, mount] = React.useState(open)
  const [size, measure] = React.useState(0)
  const [height] = React.useState(() => new Animated.Value(0))
  const first = React.useRef(open)
  React.useEffect(() => {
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

export type ChainOfThoughtProps = Theme & {
  title: string
  steps: readonly TaskStep[]
}

export type TaskStep = {
  id: string
  label: string
  status: 'pending' | 'active' | 'done' | 'error'
  detail?: string
}

// Supply public progress events from your app.
export function ChainOfThought({ title, steps, ...theme }: ChainOfThoughtProps) {
  const c = colors(theme)
  const [expanded, setExpanded] = React.useState('')
  const done = steps.filter(s => s.status === 'done').length
  return (
    <View style={[styles.card, { borderRadius: c.radius, backgroundColor: c.surface, borderColor: c.line }]}>
      <View style={styles.heading}>
        <Text style={[styles.title, { color: c.ink }]}>{title}</Text>
        <Text role="status" style={{ color: c.muted, fontWeight: '500', fontSize: 13 }}>{done} / {steps.length}</Text>
      </View>
      {steps.map((step, i) => {
        const open = expanded === step.id && Boolean(step.detail)
        const complete = step.status === 'done'
        const current = step.status === 'active'
        const failed = step.status === 'error'
        const status = { done: 'Complete', active: 'In progress', pending: 'Pending', error: 'Error' }[step.status]
        const fill = complete ? c.accent : failed ? c.ink : c.surface
        const row = (
          <>
            <View style={styles.rail}>
              {i < steps.length - 1 && <View style={[styles.line, { backgroundColor: c.line }]} />}
              <View style={[styles.bullet, {
                backgroundColor: fill, borderColor: complete || current ? c.accent : failed ? c.ink : c.muted,
              }]}>
                {complete && <View style={[styles.tick, { borderColor: inkOn(c.accent) }]} />}
                {current && <View style={[styles.dot, { backgroundColor: c.accent }]} />}
                {failed && <Text style={{ fontSize: 12, fontWeight: '700', color: c.surface }}>!</Text>}
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.row}>
                <Text style={[styles.label, { color: step.status === 'pending' ? c.muted : c.ink }]}>{step.label}</Text>
                {step.detail && <View style={[styles.arrow, {
                  borderColor: c.muted, transform: [{ rotate: open ? '-135deg' : '45deg' }],
                }]} />}
              </View>
            </View>
          </>
        )
        return step.detail ? (
          <View key={step.id}>
            <Pressable
              role="button" aria-expanded={open} accessibilityLabel={step.label + ', ' + status}
              onPress={() => setExpanded(open ? '' : step.id)}
              style={({ pressed }) => [styles.step, { opacity: pressed ? 0.72 : 1, outlineColor: c.ink }]}
            >{row}</Pressable>
            <Details open={open}>
              <View style={[styles.detail, { borderLeftColor: c.line, borderLeftWidth: i === steps.length - 1 ? 0 : 2 }]}>
                <Text style={{ color: c.muted, fontSize: 13, lineHeight: 19 }}>{step.detail}</Text>
              </View>
            </Details>
          </View>
        ) : (
          <View key={step.id} accessible accessibilityLabel={step.label + ', ' + status} style={styles.step}>{row}</View>
        )
      })}
    </View>
  )
}

const fileSteps: TaskStep[] = [
  { id: 'open', label: 'Read file', status: 'done', detail: 'Orders.csv opened.' },
  { id: 'check', label: 'Check rows', status: 'active', detail: '42 of 80 rows checked.' },
  { id: 'save', label: 'Save report', status: 'pending', detail: 'Waiting for validation.' },
]

export function Example(theme: Theme = {}) {
  return <ChainOfThought {...theme} title="File import" steps={fileSteps} />
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 292, padding: 16, borderWidth: 1 },
  heading: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 10 },
  title: { flex: 1, fontSize: 17, fontWeight: '600', letterSpacing: -0.4 },
  step: { flexDirection: 'row', gap: 10, alignItems: 'stretch' },
  rail: { width: 22, alignItems: 'center', paddingTop: 13 },
  line: { position: 'absolute', top: 26, bottom: -16, width: 2 },
  bullet: { width: 19, height: 19, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 9, height: 5, marginTop: -1, borderLeftWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '-45deg' }] },
  dot: { width: 7, height: 7, borderRadius: 4 },
  row: { minHeight: 45, flexDirection: 'row', gap: 8, alignItems: 'center' },
  label: { flex: 1, fontSize: 14, fontWeight: '500' },
  arrow: { marginRight: 4, width: 7, height: 7, borderRightWidth: 1.6, borderBottomWidth: 1.6 },
  detail: { marginLeft: 10, paddingLeft: 20, paddingBottom: 8 },
})
