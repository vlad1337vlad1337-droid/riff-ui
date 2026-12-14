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
// https://riffui.com/components/model-selector/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'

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

function usePresence(open: boolean) {
  const reduced = useReducedMotion()
  const [mounted, mount] = React.useState(open)
  const [mix] = React.useState(() => new Animated.Value(open ? 1 : 0))
  React.useEffect(() => {
    if (reduced) {
      mix.setValue(open ? 1 : 0)
      mount(open)
      return
    }
    if (open) mount(true)
    const animation = Animated.timing(mix, {
      toValue: open ? 1 : 0, duration: open ? 185 : 125,
      easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start(({ finished }) => { if (!open && finished) mount(false) })
    return () => animation.stop()
  }, [mix, reduced, open])
  return { mounted, mix }
}

export type ModelSelectorProps = Theme & {
  models: readonly { id: string; name: string; detail?: string }[]
  value: string
  onChange: (id: string) => void
  label?: string
}

function useAnchor() {
  const ref = React.useRef<View>(null)
  const { width, height } = useWindowDimensions()
  const [anchor, set] = React.useState<{ left: number; top: number; bottom: number } | null>(null)
  const [open, show] = React.useState(false)
  const { mounted, mix } = usePresence(open)
  const panelWidth = Math.max(0, Math.min(256, width - 32))
  const close = () => show(false)
  function reveal() {
    ref.current?.measureInWindow((x, y, w, h) => {
      set({ left: x + w / 2, top: y, bottom: y + h })
      show(true)
    })
  }
  React.useEffect(() => { show(false) }, [width, height])
  const below = !anchor || height - anchor.bottom >= Math.min(265, anchor.top)
  const left = Math.max(16, Math.min(width - panelWidth - 16, (anchor?.left ?? width / 2) - panelWidth / 2))
  const edge = (below ? (anchor?.bottom ?? 0) : height - (anchor?.top ?? 0)) + 8
  const position = {
    left, width: panelWidth, maxHeight: Math.max(44, height - edge - 20),
    ...(below ? { top: edge } : { bottom: edge }),
    transform: [{ translateY: mix.interpolate({ inputRange: [0, 1], outputRange: [below ? -8 : 8, 0] }) }],
  }
  return { ref, open, mounted, close, reveal, position, mix }
}

export function ModelSelector({ models, value, onChange, label = 'Choose a model', ...theme }: ModelSelectorProps) {
  const c = colors(theme)
  const a = useAnchor()
  const current = models.find(m => m.id === value)
  return (
    <>
      <Pressable
        ref={a.ref} role="button" aria-expanded={a.open} disabled={!models.length}
        accessibilityLabel={current ? current.name + ', ' + label : label}
        onPress={a.reveal}
        style={[styles.trigger, { backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line }]}
      >
        <View aria-hidden style={styles.logo}>
          {[-1, 0, 1].map(i => <View key={i} style={[styles.petal, {
            backgroundColor: c.accent, height: i ? 17 : 24, transform: [{ skewX: '-16deg' }],
          }]} />)}
        </View>
        <Text style={{ flexShrink: 1, color: c.ink, fontWeight: '600', fontSize: 15 }}>{current?.name ?? label}</Text>
        <View style={[styles.arrow, { borderColor: c.ink }]} />
      </Pressable>
      <Modal visible={a.mounted} transparent animationType="none" onRequestClose={a.close} accessibilityLabel={label}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: a.mix, backgroundColor: 'rgba(0,0,0,0.2)' }]} />
        <Pressable onPress={a.close} accessible={false} focusable={false} style={StyleSheet.absoluteFill} />
        <Animated.View accessibilityViewIsModal onAccessibilityEscape={a.close}
          style={[styles.panel, a.position, { opacity: a.mix, backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line }]}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <View role="radiogroup" accessibilityLabel={label}>
              {models.map(option => {
                const selected = value === option.id
                return (
                  <Pressable
                    key={option.id} role="radio" aria-checked={selected}
                    onPress={() => { a.close(); onChange(option.id) }}
                    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.option, {
                      backgroundColor: pressed || selected || hovered ? c.soft : 'transparent',
                      borderRadius: Math.max(0, c.radius - 6), outlineOffset: -3, outlineColor: c.ink,
                    }]}
                  >
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={{ color: c.ink, fontWeight: '600', fontSize: 15 }}>{option.name}</Text>
                      {option.detail && <Text style={{ color: c.muted, fontSize: 13 }}>{option.detail}</Text>}
                    </View>
                    {selected && <View style={[styles.check, { borderColor: c.ink }]} />}
                  </Pressable>
                )
              })}
            </View>
          </ScrollView>
          <Pressable role="button" onPress={a.close} style={styles.close}>
            <Text style={{ color: c.muted, fontWeight: '600', fontSize: 14 }}>Cancel</Text>
          </Pressable>
        </Animated.View>
      </Modal>
    </>
  )
}

const presets = [
  { id: 'quick', name: 'Riff Mini', detail: 'Short drafts' },
  { id: 'everyday', name: 'Riff Studio', detail: 'Everyday writing' },
  { id: 'long', name: 'Riff Atlas', detail: 'Long documents' },
]

// Local sample options. Supply the actual models available in your app.
export function Example(theme: Theme = {}) {
  const [value, choose] = React.useState('everyday')
  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <ModelSelector {...theme} models={presets} value={value} onChange={choose} />
      <Text style={{ color: colors(theme).muted, fontSize: 13 }}>Sample models</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  trigger: { maxWidth: '100%', minHeight: 54, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 17, gap: 14, borderWidth: 1 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  petal: { width: 5, borderRadius: 3 },
  arrow: { marginTop: -3, width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '45deg' }] },
  panel: { position: 'absolute', padding: 6, borderWidth: 1 },
  option: { minHeight: 51, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: { width: 13, height: 7, borderLeftWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '-45deg' }] },
  close: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
})
