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
// https://riffui.com/components/alert-dialog/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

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

export type AlertDialogProps = Theme & {
  visible: boolean
  title: string
  onClose: () => void
  message: string
  onConfirm: () => void
  confirmLabel: string
  cancelLabel?: string
}

function Trigger({ label, press, theme }: { label: string; press: () => void; theme: Theme }) {
  const c = colors(theme)
  return (
    <Pressable role="button" onPress={press} style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.pill, {
      backgroundColor: pressed || hovered ? c.soft : c.surface, borderRadius: c.radius, borderColor: c.line, borderWidth: 1,
    }]}>
      <View style={[s.dot, { backgroundColor: c.accent }]} />
      <Text style={[s.label, { color: c.ink }]}>{label}</Text>
      <View style={[s.chevron, { borderColor: c.muted }]} />
    </Pressable>
  )
}

export function AlertDialog({
  visible, title, message, onConfirm, onClose, confirmLabel, cancelLabel = 'Cancel', ...theme
}: AlertDialogProps) {
  const c = colors(theme)
  const { mounted, mix } = usePresence(visible)
  return (
    <Modal transparent visible={mounted} accessibilityLabel={title} onRequestClose={onClose}>
      <View style={s.overlay}>
        <Animated.View style={[s.backdrop, { opacity: mix }]} />
        <Animated.View accessibilityViewIsModal onAccessibilityEscape={onClose} style={[s.panel, {
          backgroundColor: c.surface, borderRadius: c.radius, opacity: mix,
          transform: [{ translateY: mix.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
        }]}>
          <ScrollView contentContainerStyle={{ gap: 10 }}>
            <View style={[s.center, { width: 38, height: 38, borderRadius: 19, backgroundColor: c.accent }]}>
              <Text style={{ fontSize: 22, fontWeight: '700', color: inkOn(c.accent) }}>!</Text>
            </View>
            <Text style={[s.title, { color: c.ink }]} role="heading" aria-level={2}>{title}</Text>
            <Text role="alert" style={[s.body, { color: c.muted }]}>{message}</Text>
            <View style={[s.row, { flexWrap: 'wrap', marginTop: 8 }]}>
              <Pressable role="button" onPress={onClose} style={({ pressed }) => [s.pill, {
                flexGrow: 1, backgroundColor: c.soft, borderRadius: c.radius, opacity: pressed ? 0.8 : 1,
              }]}>
                <Text style={[s.label, { color: c.ink }]}>{cancelLabel}</Text>
              </Pressable>
              <Pressable role="button" onPress={onConfirm} style={({ pressed }) => [s.pill, {
                flexGrow: 1, backgroundColor: c.accent, borderRadius: c.radius, opacity: pressed ? 0.8 : 1,
              }]}>
                <Text style={[s.label, { color: inkOn(c.accent) }]}>{confirmLabel}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  )
}

export function Example(theme: Theme = {}) {
  const [visible, show] = React.useState(false)
  const [removed, remove] = React.useState(false)
  return (
    <View>
      <Trigger label={removed ? 'Restore draft' : 'Discard draft'} theme={theme}
        press={() => removed ? remove(false) : show(true)} />
      <AlertDialog {...theme} title="Discard this draft?" visible={visible} message="Your edits will be removed from this preview."
        confirmLabel="Discard" onClose={() => show(false)} onConfirm={() => { remove(true); show(false) }} />
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, lineHeight: 22, letterSpacing: -0.5, fontWeight: '700' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 21 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pill: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 9, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  chevron: { width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '-45deg' }] },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18 },
  panel: { width: '100%', maxWidth: 360, maxHeight: '90%', padding: 16, gap: 12 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.42)' },
})
