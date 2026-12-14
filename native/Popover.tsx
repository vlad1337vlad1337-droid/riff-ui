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

// Category: Feedback
// https://riffui.com/components/popover/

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

function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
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

export type PopoverProps = Theme & {
  label: string
  title: string
  children: React.ReactNode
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

export function Popover({ label, title, children, ...theme }: PopoverProps) {
  const c = colors(theme)
  const a = useAnchor()
  return (
    <>
      <Pressable
        ref={a.ref} role="button" aria-expanded={a.open} accessibilityLabel={label} onPress={a.reveal}
        style={[styles.trigger, { borderColor: c.line, borderRadius: c.radius, backgroundColor: c.surface }]}
      >
        <View aria-hidden style={[styles.question, { backgroundColor: c.accent }]}>
          <Text style={{ color: inkOn(c.accent), fontWeight: '700' }}>?</Text>
        </View>
        <Text style={{ color: c.ink, fontSize: 15, fontWeight: '600', flexShrink: 1 }}>{label}</Text>
      </Pressable>
      <Modal visible={a.mounted} transparent animationType="none" accessibilityLabel={title} onRequestClose={a.close}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.17)', opacity: a.mix }]} />
        <Pressable onPress={a.close} accessible={false} focusable={false} style={StyleSheet.absoluteFill} />
        <Animated.View
          accessibilityViewIsModal onAccessibilityEscape={a.close}
          style={[styles.panel, a.position, { backgroundColor: c.surface, borderColor: c.line, borderRadius: c.radius }]}
        >
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text role="heading" aria-level={2} style={[styles.title, { color: c.ink }]}>{title}</Text>
            {children}
          </ScrollView>
          <Pressable role="button" onPress={a.close} style={[styles.close, { backgroundColor: c.soft, borderRadius: c.radius }]}>
            <Text style={{ color: c.ink, fontSize: 14, fontWeight: '600' }}>Got it</Text>
          </Pressable>
        </Animated.View>
      </Modal>
    </>
  )
}

export function Example(theme: Theme = {}) {
  return (
    <Popover {...theme} label="What is a passkey?" title="Passkeys">
      <Text style={{ color: colors(theme).muted, fontSize: 14, lineHeight: 21 }}>
        Use your device lock to sign in without typing a password.
      </Text>
    </Popover>
  )
}

const styles = StyleSheet.create({
  trigger: { minHeight: 50, maxWidth: '100%', paddingHorizontal: 15, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10, borderWidth: 1 },
  question: { width: 23, height: 23, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  panel: { position: 'absolute', padding: 16, borderWidth: 1 },
  title: { fontWeight: '600', fontSize: 17, letterSpacing: -0.4, marginBottom: 8 },
  close: { minHeight: 44, justifyContent: 'center', alignItems: 'center', marginTop: 14 },
})
