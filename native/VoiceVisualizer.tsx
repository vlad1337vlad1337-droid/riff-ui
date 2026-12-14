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

// Category: Voice
// https://riffui.com/components/voice-visualizer/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.24 : 0.255
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  const ink = dark ? '#fafafa' : '#171717'
  const muted = dark ? '#bcbcc2' : '#62626a'
  const soft = dark ? '#343437' : '#f3f3f5'
  const surface = dark ? '#202023' : '#ffffff'
  const card = {
    backgroundColor: surface, borderColor: dark ? '#39393e' : '#e5e5ea', borderWidth: 1,
    alignSelf: 'center', width: '100%', maxWidth: 308, padding: 16, gap: 12, borderRadius: radius,
  } as const
  return { ink, muted, soft, surface, accent: markColor(accent, dark), card, radius }
}
const row = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const
const center = { alignItems: 'center', justifyContent: 'center' } as const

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

function useSignal(on: boolean) {
  const reduced = useReducedMotion()
  const [phase] = React.useState(() => new Animated.Value(0))
  React.useEffect(() => {
    phase.stopAnimation()
    if (!on || reduced) { phase.setValue(0); return }
    const effect = Animated.loop(Animated.timing(phase, {
      toValue: 1, duration: 1400, easing: Easing.linear, isInteraction: false, useNativeDriver: Platform.OS !== 'web',
    }))
    effect.start()
    return () => effect.stop()
  }, [phase, on, reduced])
  return phase
}

export type VoiceVisualizerProps = Theme & {
  level: number
  active: boolean
  label: string
}

export function VoiceVisualizer({ level, active, label, ...theme }: VoiceVisualizerProps) {
  const c = palette(theme)
  const signal = useSignal(active)
  const gain = Number.isFinite(level) ? Math.min(1, Math.max(level, 0)) : 0
  return <View style={[c.card, center]}>
    <View role="progressbar" aria-valuenow={Math.round(gain*100)} aria-valuemin={0} aria-valuemax={100} accessibilityLabel={label} accessibilityValue={{min: 0, max: 100, now: Math.round(gain * 100)}}
      style={[center, { width: 172, height: 172 }]}>
      {Array.from({ length: 60 }, (_, i) => {
        const height = Math.round((6 + gain * (8 + 14 * Math.pow(Math.sin(i * 3.93), 2))) * 100) / 100
        return <View key={i} style={{ position: 'absolute', width: 4, height: 166, transform: [{rotate: i * 6 + 'deg'}] }}>
          <Animated.View style={{ width: 4, height, borderRadius: 2, backgroundColor: i < gain * 60 ? c.accent : c.soft,
            transform: [{scaleY: signal.interpolate({
              inputRange: [0, .25, .5, .75, 1],
              outputRange: [1, .77 + .24 * Math.sin(i), .91 + .2 * Math.cos(i * 2), .83 + .21 * Math.sin(i * 3), 1],
            })}] }}/>
        </View>
      })}
      <Text style={{ color: c.muted, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: c.ink, fontSize: 28, fontVariant: ['tabular-nums'], fontWeight: '600', letterSpacing: -1 }}>{Math.round(100 * gain)}%</Text>
    </View>
  </View>
}

export function Example(theme: Theme = {}) {
  const [selected, set] = React.useState(1)
  const c = palette(theme)
  return <View style={{ width: '100%', maxWidth: 292, gap: 8 }}>
    <VoiceVisualizer {...theme} label="Input gain" level={[.25, .64, .93][selected]!} active/>
    <View style={row}>
      {['Low', 'Mid', 'High'].map((name, i) => <Pressable key={name}
        role="button" aria-pressed={i===selected} onPress={() => set(i)}
        style={({pressed})=>[center,{flex:1,minHeight:48,backgroundColor:i===selected?c.ink:c.soft,borderRadius:c.radius,opacity:pressed?.7:1}]}>
        <Text style={{color:i===selected?c.surface:c.ink, fontWeight:'600', fontSize:14}}>{name}</Text>
      </Pressable>)}
    </View>
  </View>
}
