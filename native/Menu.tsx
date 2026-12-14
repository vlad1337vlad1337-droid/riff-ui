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
// https://riffui.com/components/menu/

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
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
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

export type MenuProps = Theme & {
  label: string
  items: readonly { id: string; label: string; disabled?: boolean }[]
  onSelect: (id: string) => void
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
  const edge = Math.max(12, (below ? (anchor?.bottom ?? 0) : height - (anchor?.top ?? 0)) + 8)
  const position = {
    left, width: panelWidth, maxHeight: Math.max(44, height - edge - 20),
    ...(below ? { top: edge } : { bottom: edge }),
    transform: [{ translateY: mix.interpolate({ inputRange: [0, 1], outputRange: [below ? -8 : 8, 0] }) }],
  }
  return { ref, open, mounted, close, reveal, position, mix }
}

export function Menu({ label, items, onSelect, ...theme }: MenuProps) {
  const c = colors(theme)
  const a = useAnchor()
  const refs = React.useRef<(View | null)[]>([])
  const [hover, setHover] = React.useState<number | null>(null)
  const enabled = items.flatMap((item, index) => item.disabled ? [] : [index])
  function keyboard(i: number) {
    if (Platform.OS !== 'web') return {}
    return {
      onKeyDown(e: { key: string; preventDefault(): void }) {
        const pos = enabled.indexOf(i)
        const keys: Record<string, number> = {
          ArrowDown: (pos + 1) % enabled.length,
          ArrowUp: (pos + enabled.length - 1) % enabled.length,
          Home: 0, End: enabled.length - 1,
        }
        const target = enabled[keys[e.key]!]
        if (typeof target !== 'number') return
        e.preventDefault()
        refs.current[target]?.focus()
      },
    }
  }
  return (
    <>
      <Pressable
        ref={a.ref} role="button" aria-expanded={a.open} disabled={!enabled.length}
        accessibilityLabel={label} onPress={a.reveal}
        style={[styles.trigger, { backgroundColor: c.surface, borderColor: c.line, borderRadius: c.radius }]}
      >
        <Text style={{ color: c.ink, fontSize: 15, fontWeight: '600', flexShrink: 1 }}>{label}</Text>
        <View style={styles.dots}>
          {[0, 1, 2].map(key => <View key={key} style={[styles.dot, { backgroundColor: c.accent }]} />)}
        </View>
      </Pressable>
      <Modal visible={a.mounted} transparent animationType="none" onRequestClose={a.close} accessibilityLabel={label}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: a.mix, backgroundColor: 'rgba(0,0,0,0.19)' }]} />
        <Pressable onPress={a.close} accessible={false} focusable={false} style={StyleSheet.absoluteFill} />
        <Animated.View
          accessibilityViewIsModal onAccessibilityEscape={a.close}
          style={[styles.panel, a.position, { backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line }]}
        >
          <ScrollView keyboardShouldPersistTaps="handled">
            <View role="menu" accessibilityLabel={label}>
              {items.map((item, i) => (
                <Pressable
                  key={item.id} {...keyboard(i)} ref={node => { refs.current[i] = node }}
                  role="menuitem" accessibilityLabel={item.label} disabled={item.disabled}
                  tabIndex={item.disabled ? -1 : 0}
                  onHoverIn={() => setHover(i)} onHoverOut={() => setHover(null)}
                  onPress={() => { setHover(null); a.close(); onSelect(item.id) }}
                  style={({ pressed }) => [styles.option, {
                    backgroundColor: pressed || hover === i ? c.soft : 'transparent', borderRadius: Math.max(0, c.radius - 6),
                    outlineOffset: -3, outlineColor: c.ink,
                  }]}
                >
                  <Text style={{ color: item.disabled ? c.muted : c.ink, fontWeight: '500', fontSize: 15 }}>
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
          <Pressable role="button" onPress={a.close} style={[styles.cancel, { borderColor: c.line }]}>
            <Text style={{ color: c.muted, fontSize: 14, fontWeight: '600' }}>Cancel</Text>
          </Pressable>
        </Animated.View>
      </Modal>
    </>
  )
}

export function Example(theme: Theme = {}) {
  const [pinned, pin] = React.useState(false)
  const [copies, copy] = React.useState(0)
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <Text role="status" style={{ fontSize: 14, color: colors(theme).muted }}>{pinned ? 'Pinned' : 'Draft'} · Copies {copies}</Text>
      <Menu {...theme} label="Note actions"
        items={[
          { id: 'pin', label: pinned ? 'Unpin note' : 'Pin note' },
          { id: 'copy', label: 'Duplicate note' },
          { id: 'undo', label: 'Undo duplicate', disabled: copies === 0 },
        ]}
        onSelect={id => {
          if (id === 'pin') pin(!pinned)
          else copy(n => id === 'copy' ? n + 1 : Math.max(0, n - 1))
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  trigger: { minHeight: 50, maxWidth: '100%', alignItems: 'center', flexDirection: 'row', gap: 15, paddingHorizontal: 17, borderWidth: 1 },
  dots: { flexDirection: 'row', gap: 3 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  panel: { position: 'absolute', padding: 6, borderWidth: 1 },
  option: { justifyContent: 'center', minHeight: 48, paddingHorizontal: 12 },
  cancel: { alignItems: 'center', justifyContent: 'center', minHeight: 44, borderTopWidth: 1 },
})
