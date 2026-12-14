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
// https://riffui.com/components/toast/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Opt in only after checking the platform preference. Safe for server rendering.
function useMotionAllowed() {
  const [allowed, setAllowed] = React.useState(false)
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener(event: 'change', handler: () => void): void
        removeEventListener(event: 'change', handler: () => void): void
      }
      const browser = globalThis as { matchMedia?: (query: string) => Media }
      const media = browser.matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setAllowed(!media.matches)
      update()
      media.addEventListener('change', update)
      return () => media.removeEventListener('change', update)
    }
    let live = true
    const update = (reduced: boolean) => { if (live) setAllowed(!reduced) }
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    return () => { live = false; sub.remove() }
  }, [])
  return allowed
}

function usePresence(visible: boolean) {
  const allowed = useMotionAllowed()
  const [mounted, setMounted] = React.useState(visible)
  const [progress] = React.useState(() => new Animated.Value(visible ? 1 : 0))
  React.useEffect(() => {
    if (!allowed) {
      progress.setValue(visible ? 1 : 0)
      setMounted(visible)
      return
    }
    if (visible) setMounted(true)
    const animation = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 275 : 170,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start(({ finished }) => { if (finished && !visible) setMounted(false) })
    return () => animation.stop()
  }, [visible, allowed, progress])
  return { mounted, progress }
}

export type ToastProps = Theme & {
  message: string
  visible: boolean
  onDismiss: () => void
  duration?: number
}

// Mount in a persistent overlay or an inline status area.
export function Toast({
  message, visible, onDismiss, duration = 0, accent = '#ff5425', dark = false, radius = 14,
}: ToastProps) {
  const { mounted, progress } = usePresence(visible)
  const callback = React.useRef(onDismiss)
  React.useEffect(() => { callback.current = onDismiss }, [onDismiss])
  React.useEffect(() => {
    if (!visible || duration <= 0) return
    const id = setTimeout(() => callback.current(), duration)
    return () => clearTimeout(id)
  }, [visible, message, duration])

  if (!mounted) return null
  const ink = dark ? '#fafafa' : '#171717'

  return (
    <Animated.View style={[styles.toast, {
      opacity: progress,
      transform: [
        { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) },
        { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
      ],
      borderRadius: radius, backgroundColor: dark ? '#202020' : '#fff',
      borderColor: dark ? '#393939' : '#e8e8e8',
    }]}>
      <View style={styles.icon}>
        <View style={[StyleSheet.absoluteFill, { borderRadius: 16, backgroundColor: accent, opacity: dark ? 0.32 : 0.18 }]} />
        <View style={[styles.tick, { borderColor: ink }]} />
      </View>
      <Text role="status" accessibilityLiveRegion="polite" style={[styles.message, { color: ink }]}>
        {message}
      </Text>
      <Pressable
        role="button"
        accessibilityLabel="Dismiss notification"
        onPress={onDismiss}
        style={({ pressed }) => [styles.dismiss, { opacity: pressed ? 0.5 : 1 }]}
      >
        <View style={[styles.line, { backgroundColor: ink, transform: [{ rotate: '45deg' }] }]} />
        <View style={[styles.line, { backgroundColor: ink, transform: [{ rotate: '-45deg' }] }]} />
      </Pressable>
    </Animated.View>
  )
}

export function Example({ accent = '#ff5425', dark = false, radius = 14 }: Theme = {}) {
  const [visible, setVisible] = React.useState(true)
  return (
    <View style={styles.stage}>
      {!visible && (
        <Pressable
          role="button"
          onPress={() => setVisible(true)}
          style={({ pressed }) => [styles.trigger, {
            borderRadius: radius, backgroundColor: dark ? '#fafafa' : '#171717', opacity: pressed ? 0.7 : 1,
          }]}
        >
          <Text style={{ color: dark ? '#171717' : '#fff', fontSize: 15, fontWeight: '600' }}>Show toast</Text>
        </Pressable>
      )}
      <Toast
        dark={dark}
        accent={accent}
        radius={radius}
        visible={visible}
        message="Changes saved"
        onDismiss={() => setVisible(false)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  toast: {
    alignSelf: 'center', width: '100%', maxWidth: 312, borderWidth: 1, paddingLeft: 11,
    paddingRight: 3, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  icon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 13, height: 8, borderLeftWidth: 2, borderBottomWidth: 2, marginTop: -3, transform: [{ rotate: '-45deg' }] },
  message: { flex: 1, fontSize: 14, fontWeight: '600', letterSpacing: -0.3 },
  dismiss: { width: 44, height: 48, borderRadius: 22, outlineOffset: -3, alignItems: 'center', justifyContent: 'center' },
  line: { width: 16, height: 1.5, borderRadius: 1, position: 'absolute' },
  stage: { width: '100%', minHeight: 66, justifyContent: 'center', alignItems: 'center' },
  trigger: { position: 'absolute', minHeight: 48, paddingVertical: 10, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
})
