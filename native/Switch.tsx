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

// Category: Inputs
// https://riffui.com/components/switch/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, Animated, I18nManager, Pressable, StyleSheet, Text, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
// Non-button roles in React Native Web need an explicit Space shortcut.
const spaceKey = Platform.OS === 'web' ? {
  onKeyDown(e: { key: string; repeat?: boolean; currentTarget: { click(): void; tagName: string }; preventDefault(): void }) {
    if (e.key !== ' ' || e.currentTarget.tagName === 'BUTTON') return
    e.preventDefault()
    if (!e.repeat) e.currentTarget.click()
  },
} : {}

type Theme = { accent?: string; dark?: boolean; radius?: number }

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
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
    }
    let active = true
    const handle = (value: boolean) => { if (active) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', handle)
    AccessibilityInfo.isReduceMotionEnabled().then(handle, () => handle(true))
    return () => { active = false; sub.remove() }
  }, [])
  return reduced
}

function useSpring(target: number, reduced: boolean) {
  const [position] = useState(() => new Animated.Value(target))
  const last = useRef(target)
  useEffect(() => {
    const changed = last.current !== target
    last.current = target
    if (!changed || reduced) return position.setValue(target)
    const animation = Animated.spring(position, {
      toValue: target, stiffness: 390, damping: 27, mass: 0.76, overshootClamping: true,
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [target, reduced, position])
  return position
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722
}

export type SwitchProps = Theme & {
  label: string
  value: boolean
  onValueChange: (value: boolean) => void
  disabled?: boolean
}

export function Switch({
  label, value, onValueChange, disabled = false,
  accent = '#ff5425', dark = false, radius = 14,
}: SwitchProps) {
  const reduced = useReducedMotion()
  const level = luminance(accent)
  const needsRim = dark ? level < 0.21 : level > 0.29
  const thumb = value && level > 0.29 ? '#161618' : '#fff'
  const position = useSpring(value ? 1 : 0, reduced)
  const translateX = position.interpolate({ inputRange: [0, 1], outputRange: [0, I18nManager.isRTL ? -21 : 21] })

  return (
    <Pressable
      role="switch" {...spaceKey}
      accessibilityLabel={label}
      aria-checked={value}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={({ pressed, hovered }: TouchState) => [styles.row, { opacity: disabled ? 0.45 : 1, outlineColor: dark ? '#fafafa' : '#171717', borderRadius: radius,
        backgroundColor: !disabled && (pressed || hovered) ? (dark ? '#ffffff0e' : '#00000008') : 'transparent' }]}
    >
      <Text style={[styles.label, { color: dark ? '#fafafa' : '#171717' }]}>{label}</Text>
      <View style={[styles.track, { borderRadius: radius, backgroundColor: dark ? '#797981' : '#808086' }]}>
        <Animated.View style={[StyleSheet.absoluteFillObject, {
          borderRadius: radius, backgroundColor: accent, opacity: position,
        }]} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, {
          opacity: value && needsRim ? 1 : 0, borderWidth: 1, borderRadius: radius, borderColor: dark ? '#c1c1c5' : '#606067',
        }]} />
        <Animated.View style={[styles.thumb, {
          backgroundColor: thumb,
          borderRadius: Math.max(0, radius - 3), transform: [{ translateX }],
        }]} />
      </View>
    </Pressable>
  )
}

export function Example({ dark=false, radius=14, ...theme }:Theme={}) {
  const [notify,toggle]=useState(true)
  const [sleep,rest]=useState(false)
  const line=dark?'#38383d':'#e8e8eb'
  const ink=dark?'#fafafa':'#171717'
  return <View style={[styles.example,{borderRadius:radius,backgroundColor:dark?'#1e1e21':'#fff',borderColor:line}]}>
    <View style={styles.setting}>
      <View aria-hidden style={{width:16,alignItems:'center'}}>
        <View style={{width:12,height:13,borderWidth:1.6,borderColor:ink,borderTopLeftRadius:8,borderTopRightRadius:8,borderBottomLeftRadius:2,borderBottomRightRadius:2}}/>
        <View style={{width:4,height:1.8,borderRadius:2,marginTop:1,backgroundColor:ink}}/>
      </View>
      <View style={{flex:1}}><Switch {...theme} dark={dark} radius={radius} label="Notifications" value={notify} onValueChange={toggle}/></View>
    </View>
    <View style={{height:1,backgroundColor:line}}/>
    <View style={styles.setting}>
      <View aria-hidden style={{width:16,height:16,overflow:'hidden'}}>
        <View style={{width:15,height:15,borderRadius:9,borderColor:ink,borderWidth:1.5}}/>
        <View style={{width:16,height:16,position:'absolute',top:-5,left:5,borderRadius:9,borderWidth:1.5,borderColor:ink,backgroundColor:dark?'#1e1e21':'#fff'}}/>
      </View>
      <View style={{flex:1}}><Switch {...theme} dark={dark} radius={radius} label="Sleep mode" value={sleep} onValueChange={rest}/></View>
    </View>
  </View>
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: 9,
  },
  label: { fontSize: 14, fontWeight: '500', letterSpacing: -0.25, flexShrink: 1 },
  track: { width: 49, height: 28, padding: 3 },
  thumb: { width: 22, height: 22 },
  example:{width:'100%',maxWidth:312,paddingHorizontal:14,paddingVertical:8,borderWidth:1},
  setting:{flexDirection:'row',alignItems:'center',gap:9},
})
