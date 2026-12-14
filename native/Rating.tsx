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
// https://riffui.com/components/rating/

import { useState, useRef, useEffect } from 'react'
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722
}

export type RatingProps = Theme & {
  value: number
  onChange: (value: number) => void
  label: string
}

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



const moods = ['Very unhappy', 'Unhappy', 'Neutral', 'Happy', 'Very happy']

// Facial expressions are drawn with native views and are consistent across fonts.
function Mood({score, active, accent, dark, reduced}: {
  score: number; active: boolean; accent: string; dark: boolean; reduced: boolean
}) {
  const scale = useSpring(active ? 1.07 : 1, reduced)
  const level = luminance(accent)
  const ink = active ? (level > 0.179 ? '#000' : '#fff') : dark ? '#bcbcc2' : '#68686e'
  const rim = (dark ? level < 0.16 : level > 0.29) ? ink : accent
  const frown = score < 3
  const depth = score === 1 || score === 5 ? 7 : 4
  return (
    <Animated.View style={[styles.face, {
      transform: [{scale}], backgroundColor: active ? accent : 'transparent',
      borderColor: active ? rim : dark ? '#8a8a91' : '#85858c',
    }]}>
      <View style={styles.eyes}>
        {[0,1].map(side => <View key={side} style={[styles.eye, {backgroundColor:ink}]} />)}
      </View>
      {score === 3 ? <View style={[styles.flat, { backgroundColor: ink }]} /> :
        <View style={[styles.mouth, {height:depth, transform:[{rotate:frown?'180deg':'0deg'}]}]}>
          <View style={[styles.arc, {borderColor:ink, height:depth*2}]} />
        </View>}
    </Animated.View>
  )
}

export function Rating({value, label, onChange, accent = '#ff5425', dark = false}: RatingProps) {
  const reduced = useReducedMotion()
  return (
    <View role="radiogroup" accessibilityLabel={label} style={styles.row}>
      {moods.map((name,i) => (
        <Pressable key={name} role="radio" {...spaceKey} accessibilityLabel={name+', '+(i+1)+' out of 5'}
          aria-checked={i+1 === value}
          onPress={() => onChange(i+1)}
          style={({ pressed, hovered }: TouchState) => [styles.item,{ outlineColor:dark?'#fafafa':'#171717', outlineOffset:-3,
            backgroundColor:pressed || hovered ? (dark?'#ffffff14':'#0000000a') : 'transparent' }]}>
          <Mood reduced={reduced} score={i+1} active={i+1===value} accent={accent} dark={dark} />
        </Pressable>
      ))}
    </View>
  )
}

export function Example({dark=false, radius=14,...theme}:Theme={}) {
  const [rating, setRating] = useState(4)
  const label = 'Rate your experience'
  return <View style={{width:'100%',maxWidth:312,alignItems:'center',paddingTop:15,paddingBottom:8,paddingHorizontal:4,
    gap:8,borderRadius:radius,borderWidth:1,borderColor:dark?'#37373b':'#e8e8eb',backgroundColor:dark?'#1e1e21':'#fff'}}>
    <Text style={{fontWeight:'600',fontSize:14,color:dark?'#fafafa':'#171717'}}>{label}</Text>
    <Rating {...theme} dark={dark} label={label} value={rating} onChange={setRating} />
  </View>
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', width: 250, maxWidth: '100%', alignSelf:'center' },
  item: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius:30 },
  face: { width:32, height:32, borderWidth:1.75, borderRadius:16, alignItems:'center' },
  eyes: { flexDirection:'row', gap:7, position:'absolute', top:8 },
  eye: { width:3, height:4, borderRadius:2 },
  mouth: { position:'absolute', top:16, width:14, overflow:'hidden' },
  arc: { width:14, borderRadius:7, borderWidth:2, position:'absolute', bottom:0 },
  flat: { position:'absolute', width:12, height:2, borderRadius:1, top:18 },
})
