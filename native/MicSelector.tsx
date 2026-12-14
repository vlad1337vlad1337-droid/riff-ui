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
// https://riffui.com/components/mic-selector/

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

function Line({ active, accent }: { active: boolean; accent: string }) {
  const phase = useSignal(active)
  return <View aria-hidden style={{ ...row, gap: 3, height: 24 }}>
    {[8, 15, 21, 12, 7].map((height, i) => <Animated.View key={height} style={{
      width: 3, borderRadius: 2, height, backgroundColor: accent, transform: [{scaleY: phase.interpolate({
        inputRange: [0, .25, .5, .75, 1], outputRange: i % 2 ? [1,.5,1.1,.7,1] : [1,1.1,.6,1.1,1],
      })}],
    }}/>)}
  </View>
}
export type MicSelectorProps = Theme & {
  inputs: readonly string[]
  value: number
  title: string
  active: boolean
  onChange: (index: number) => void
}

export function MicSelector({ inputs, value, title, active, onChange, ...theme }: MicSelectorProps) {
  const c = palette(theme)
  return <View style={c.card}>
    <View style={row}>
      <Text style={{ flex: 1, fontSize: 17, fontWeight: '600', color: c.ink }}>{title}</Text>
      <Line active={active} accent={c.accent}/>
    </View>
    <View role="radiogroup" accessibilityLabel={title} style={{ gap: 4 }}>
      {inputs.map((input, i) => {
        const selected = i === value
        return <Pressable key={i} role="radio" aria-checked={selected} accessibilityState={{checked: selected}} onPress={() => onChange(i)}
          style={({ pressed }) => [row, { minHeight: 48, paddingHorizontal: 8, borderRadius: c.radius * .7,
            backgroundColor: selected || pressed ? c.soft : c.surface, opacity: pressed ? .7 : 1 }]}>
          <View aria-hidden style={[center, { width: 18, height: 18, borderRadius: 9, borderWidth: 1.6, borderColor: selected ? c.accent : c.muted }]}>
            {selected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.accent }}/>}
          </View>
          <Text style={{ flex: 1, color: c.ink, fontSize: 14, fontWeight: selected ? '600' : '400' }}>{input}</Text>
        </Pressable>
      })}
    </View>
  </View>
}

export function Example(theme: Theme = {}) {
  const [value, select] = React.useState(1)
  return <MicSelector {...theme} value={value} onChange={select} title="Audio input"
    inputs={['Built-in microphone', 'Studio USB', 'Wireless buds']} active />
}
