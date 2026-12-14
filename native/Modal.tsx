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
// https://riffui.com/components/modal/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Modal as NativeModal, Platform, Pressable, ScrollView, StyleSheet, Text, View, TextInput, KeyboardAvoidingView } from 'react-native'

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

export type ModalProps = Theme & {
  visible: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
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

export function Modal({ visible, title, onClose, children, ...theme }: ModalProps) {
  const c = colors(theme)
  const { mix, mounted } = usePresence(visible)
  return (
    <NativeModal transparent visible={mounted} accessibilityLabel={title} onRequestClose={onClose}>
      <KeyboardAvoidingView style={s.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.View style={[s.backdrop, { opacity: mix }]} />
        <Pressable onPress={onClose} accessible={false} focusable={false} style={StyleSheet.absoluteFill} />
        <Animated.View accessibilityViewIsModal onAccessibilityEscape={onClose}
          style={[s.panel, { backgroundColor: c.surface, borderRadius: c.radius, opacity: mix, transform: [
            { scale: mix.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
          ] }]}>
          <View style={s.row}>
            <View style={[s.dot, { backgroundColor: c.accent }]} />
            <Text role="heading" aria-level={2} style={[s.title, { color: c.ink, flex: 1 }]}>{title}</Text>
            <Pressable role="button" onPress={onClose} accessibilityLabel="Close modal" style={s.target}>
              <Text style={{ color: c.ink, fontSize: 24 }}>×</Text>
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 4 }}>{children}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </NativeModal>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [visible, show] = React.useState(false)
  const [name, save] = React.useState('My playlist')
  const [draft, edit] = React.useState(name)
  const [focused, focus] = React.useState(false)
  function submit() {
    if (!draft.trim()) return
    save(draft.trim())
    show(false)
  }
  return (
    <View style={[s.center, { gap: 12, maxWidth: '100%' }]}>
      <Text numberOfLines={1} style={[s.title, { color: c.ink }]}>{name}</Text>
      <Trigger theme={theme} label="Rename playlist" press={() => { edit(name); show(true) }} />
      <Modal {...theme} visible={visible} title="Rename playlist" onClose={() => show(false)}>
        <TextInput accessibilityLabel="Playlist name" onFocus={() => focus(true)} onBlur={() => focus(false)} value={draft} maxLength={40} onChangeText={edit}
          onSubmitEditing={submit} returnKeyType="done" selectTextOnFocus
          style={{ backgroundColor: c.soft, borderRadius: c.radius, fontSize: 16, color: c.ink, padding: 13,
            borderWidth: 1, borderColor: focused ? c.ink : c.line, outlineWidth: 0,
            boxShadow: focused ? '0 0 0 3px ' + (c.dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)') : 'none' }} />
        <Pressable role="button" disabled={!draft.trim()} onPress={submit} style={[s.pill, {
          backgroundColor: c.accent, borderRadius: c.radius, marginTop: 16, opacity: !draft.trim() ? 0.6 : 1,
        }]}>
          <Text style={[s.label, { color: inkOn(c.accent) }]}>Save</Text>
        </Pressable>
      </Modal>
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, lineHeight: 22, letterSpacing: -0.5, fontWeight: '700' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  target: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  pill: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 9, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  chevron: { width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '-45deg' }] },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18 },
  panel: { width: '100%', maxWidth: 360, maxHeight: '90%', padding: 16, gap: 12 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.42)' },
})
