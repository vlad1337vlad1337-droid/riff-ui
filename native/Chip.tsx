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
// https://riffui.com/components/chip/

import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'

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

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fbfbfb' : '#171717',
    muted: dark ? '#bcbcc2' : '#656568',
    surface: dark ? '#202022' : '#fff',
    soft: dark ? '#333335' : '#f3f3f5',
    line: dark ? '#3d3d40' : '#e8e8eb',
  }
}

function inkOn(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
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

function useTween(value: number, duration = 220) {
  const reduced = useReducedMotion()
  const [mix] = useState(() => new Animated.Value(value))
  useEffect(() => {
    if (reduced) {
      mix.setValue(value)
      return
    }
    const animation = Animated.timing(mix, {
      toValue: value, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [value, duration, mix, reduced])
  return mix
}

export type ChipProps = Theme & {
  label: string
  selected: boolean
  onChange: (value: boolean) => void
  count?: number
}

export function Chip({ label, selected, onChange, count, ...theme }: ChipProps) {
  const c = palette(theme)
  const mark = useTween(selected ? 1 : 0, 175)
  const color = selected ? inkOn(c.accent) : c.ink
  return (
    <Pressable role="checkbox" {...spaceKey} aria-checked={selected} onPress={() => onChange(!selected)}
      style={({ pressed, hovered }: TouchState) => ({ minHeight: 44, justifyContent: 'center', maxWidth: '100%', opacity: pressed ? 0.85 : hovered ? 0.86 : 1 })}>
      <View style={{
        flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: Math.min(24, c.radius * 1.5),
        backgroundColor: selected ? c.accent : c.surface, paddingVertical: 8, paddingHorizontal: 12,
        borderWidth: 1, borderColor: selected ? c.accent : c.line,
      }}>
        <View aria-hidden style={{ width: 12, height: 14, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={{ width: 11, height: 6, borderLeftWidth: 2, borderBottomWidth: 2, marginTop: -2, borderColor: color, opacity: mark, transform: [{ rotate: '-45deg' }, { scale: mark }] }} />
          <Animated.View style={{ position: 'absolute', opacity: Animated.subtract(1, mark) }}>
            {[0, 90].map(angle => <View key={angle} style={{ position: 'absolute', left: -5, top: -1, width: 11, height: 2, borderRadius: 1, backgroundColor: color, transform: [{ rotate: angle + 'deg' }] }} />)}
          </Animated.View>
        </View>
        <Text style={{ fontSize: 14, fontWeight: '600', color, flexShrink: 1 }}>{label}</Text>
        {count != null && <Text style={{ color, fontSize: 12, fontWeight: '600' }}>{count}</Text>}
      </View>
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const [chosen, set] = useState(['Jazz'])
  return (
    <View style={{ maxWidth: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
      {['Jazz', 'Soul', 'Ambient'].map(name => (
        <Chip key={name} {...theme} label={name} selected={chosen.includes(name)}
          onChange={on => set(on ? [...chosen, name] : chosen.filter(item => item !== name))} />
      ))}
    </View>
  )
}
