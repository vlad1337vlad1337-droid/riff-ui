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
// https://riffui.com/components/dialog/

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

export type DialogProps = Theme & {
  visible: boolean
  title: string
  children: React.ReactNode
  onClose: () => void
  onConfirm: () => void
  confirmLabel?: string
  cancelLabel?: string
}

export function Dialog({
  title, visible, children, onClose, onConfirm, confirmLabel = 'Confirm', cancelLabel = 'Cancel', ...theme
}: DialogProps) {
  const c = colors(theme)
  const { mounted, mix } = usePresence(visible)
  return (
    <Modal visible={mounted} transparent animationType="none" accessibilityLabel={title} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: mix, backgroundColor: 'rgba(0,0,0,0.42)' }]} />
        <Pressable onPress={onClose} accessible={false} focusable={false} style={StyleSheet.absoluteFill} />
        <Animated.View accessibilityViewIsModal onAccessibilityEscape={onClose} style={[styles.dialog, {
          backgroundColor: c.surface, borderRadius: c.radius, transform: [
            { scale: mix.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
            { translateY: mix.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
          ],
        }]}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text role="heading" aria-level={2} style={[styles.title, { color: c.ink }]}>{title}</Text>
            {children}
          </ScrollView>
          <View style={styles.actions}>
            {[cancelLabel, confirmLabel].map((label, index) => (
              <Pressable
                key={index} role="button" disabled={!visible} onPress={index ? onConfirm : onClose}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.action, {
                  backgroundColor: index ? c.accent : c.soft, borderRadius: c.radius,
                  opacity: pressed ? 0.8 : hovered ? 0.93 : 1, outlineColor: c.ink,
                }]}
              >
                <Text style={{ color: index ? inkOn(c.accent) : c.ink, fontWeight: '600', fontSize: 15 }}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      </View>
    </Modal>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [open, show] = React.useState(false)
  const [archived, archive] = React.useState(false)
  return (
    <>
      <Pressable role="button" onPress={() => archived ? archive(false) : show(true)}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.trigger, {
          backgroundColor: c.ink, borderRadius: c.radius, opacity: pressed ? 0.85 : hovered ? 0.93 : 1,
        }]}>
        <Text style={{ color: c.surface, fontWeight: '600', fontSize: 15 }}>{archived ? 'Restore draft' : 'Archive draft'}</Text>
      </Pressable>
      <Dialog
        {...theme} visible={open} title="Archive this draft?" confirmLabel="Archive"
        onClose={() => show(false)} onConfirm={() => { archive(true); show(false) }}
      >
        <Text style={{ color: c.muted, fontSize: 15, lineHeight: 22 }}>You can restore this draft later.</Text>
      </Dialog>
    </>
  )
}

const styles = StyleSheet.create({
  trigger: { minHeight: 48, paddingHorizontal: 19, justifyContent: 'center', alignItems: 'center' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18 },
  dialog: { width: '100%', maxWidth: 350, maxHeight: '90%', padding: 22 },
  title: { fontWeight: '700', fontSize: 21, letterSpacing: -0.5, marginBottom: 8 },
  actions: { gap: 8, flexDirection: 'row', flexWrap: 'wrap', marginTop: 22 },
  action: { flexGrow: 1, minHeight: 48, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
})
