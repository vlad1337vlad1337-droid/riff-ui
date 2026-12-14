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

// Category: Actions
// https://riffui.com/components/context-menu/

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

export type ContextMenuProps = Theme & {
  label: string
  children: React.ReactNode
  actions: readonly { label: string; onPress: () => void }[]
  onPress?: () => void
}

export function ContextMenu({ label, children, actions, onPress, ...theme }: ContextMenuProps) {
  const c = colors(theme)
  const [open, show] = React.useState(false)
  const { mounted, mix } = usePresence(open)
  const close = () => show(false)
  const reveal = () => show(true)
  const web = Platform.OS === 'web' ? {
    onContextMenu: (event: { preventDefault(): void }) => { event.preventDefault(); reveal() },
  } : {}
  return (
    <View {...web} style={[s.card, s.row, {
      paddingHorizontal: 10, borderRadius: c.radius, borderColor: c.line, backgroundColor: c.surface,
    }]}>
      <Pressable role="button" onPress={onPress ?? reveal} onLongPress={reveal}
        style={({ pressed }) => ({ flex: 1, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}>
        {children}
      </Pressable>
      <Pressable role="button" accessibilityLabel={'Actions for ' + label} aria-expanded={open} onPress={reveal}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.target, s.row, { borderRadius: c.radius, gap: 3, backgroundColor: pressed || hovered ? c.soft : 'transparent' }]}>
        {[0, 1, 2].map(n => <View key={n} style={[s.dot, { width: 4, height: 4, backgroundColor: c.ink }]} />)}
      </Pressable>
      <Modal visible={mounted} transparent accessibilityLabel={label} onRequestClose={close}>
        <View style={s.overlay}>
          <Animated.View style={[s.backdrop, { opacity: mix }]} />
          <Pressable onPress={close} accessible={false} focusable={false} style={StyleSheet.absoluteFill} />
          <Animated.View accessibilityViewIsModal onAccessibilityEscape={close} style={[s.panel, {
            opacity: mix, maxWidth: 282, padding: 9, backgroundColor: c.surface, borderRadius: c.radius,
            transform: [{ scale: mix.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }],
          }]}>
            <Text role="heading" aria-level={2} style={[s.label, { padding: 10, color: c.ink }]}>{label}</Text>
            <ScrollView>{actions.map(action => (
              <Pressable key={action.label} role="button" onPress={() => { close(); action.onPress() }}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.item, { backgroundColor: pressed || hovered ? c.soft : 'transparent', borderRadius: c.radius }]}>
                <View style={[s.dot, { backgroundColor: c.accent }]} />
                <Text style={[s.body, { color: c.ink, flex: 1 }]}>{action.label}</Text>
              </Pressable>
            ))}</ScrollView>
            <Pressable role="button" onPress={close} style={[s.pill, { backgroundColor: c.soft, borderRadius: c.radius }]}>
              <Text style={[s.label, { color: c.ink }]}>Cancel</Text>
            </Pressable>
          </Animated.View>
        </View>
      </Modal>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [pinned, pin] = React.useState(false)
  const [muted, mute] = React.useState(false)
  return (
    <ContextMenu {...theme} label="Studio chat" actions={[
      { label: pinned ? 'Unpin' : 'Pin chat', onPress: () => pin(!pinned) },
      { label: muted ? 'Unmute' : 'Mute updates', onPress: () => mute(!muted) },
    ]}>
      <View style={[s.row, { minHeight: 72 }]}>
        <View aria-hidden style={[s.center, { width: 36, height: 36, borderRadius: 18, backgroundColor: c.accent }]}>
          <Emblem color={inkOn(c.accent)}/>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.label, { color: c.ink }]}>Studio chat</Text>
          <Text style={[s.small, { color: c.muted }]}>{pinned ? 'Pinned · ' : ''}{muted ? 'Muted' : 'All updates'}</Text>
        </View>
      </View>
    </ContextMenu>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 21 },
  small: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  target: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 6 },
  pill: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 9, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18 },
  panel: { width: '100%', maxWidth: 360, maxHeight: '90%', padding: 16, gap: 12 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.42)' },
})

function Emblem({color,index=0}:{color:string;index?:number}){
  return <View aria-hidden pointerEvents="none" style={{width:24,height:24,alignItems:'center',justifyContent:'center'}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:2.4,transform:[{rotate:'17deg'}]}}>{[13,21,12].map((h,i)=><View key={i} style={{width:4.7,height:h,marginTop:i===0?6:0,borderRadius:4,backgroundColor:color}}/>)}</View>
  </View>
}
