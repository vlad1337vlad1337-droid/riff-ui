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

// Category: Display
// https://riffui.com/components/item-card-group/

import { useEffect, useRef, useState, type ReactNode } from 'react'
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
  const limit = dark ? 0.2 : 0.294
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent: markColor(accent, dark), radius, dark,
    ink: dark ? '#fbfbfb' : '#171717',
    muted: dark ? '#bcbcc2' : '#656568',
    surface: dark ? '#202022' : '#fff',
    soft: dark ? '#333335' : '#f3f3f5',
    line: dark ? '#3d3d40' : '#e8e8eb',
  }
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
      // Defer OS preference changes so a page with many mounted previews can update safely.
      let timer: ReturnType<typeof setTimeout> | undefined
      const changed = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = setTimeout(update, 0)
      }
      media.addEventListener?.('change', changed)
      return () => { if (timer !== undefined) clearTimeout(timer); media.removeEventListener?.('change', changed) }
    }
    let active = true
    const handle = (value: boolean) => { if (active) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', handle)
    AccessibilityInfo.isReduceMotionEnabled().then(handle, () => handle(true))
    return () => { active = false; sub.remove() }
  }, [])
  return reduced
}

function useReveal(key: string | number | boolean) {
  const reduced = useReducedMotion()
  const [amount] = useState(() => new Animated.Value(1))
  const prior = useRef(key)
  useEffect(() => {
    const changed = prior.current !== key
    prior.current = key
    if (reduced || !changed) {
      amount.setValue(1)
      return
    }
    amount.setValue(0)
    const anim = Animated.timing(amount, {
      toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    })
    anim.start()
    return () => anim.stop()
  }, [amount, key, reduced])
  return {
    opacity: amount.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
  }
}

function Vinyl({ color, size }: { color: string; size: number }) {
  return (
    <View aria-hidden style={{
      backgroundColor: color, width: size, height: size, borderRadius: size * 0.12, overflow: 'hidden',
      alignItems: 'center', justifyContent: 'center',
    }}>
      <View style={{
        width: size * 0.88, height: size * 0.88, borderRadius: size, alignItems: 'center',
        justifyContent: 'center', backgroundColor: '#1c1c1e', transform: [{ translateX: size * 0.1 }],
      }}>
        {[0.78, 0.66, 0.54].map(p => (
          <View key={p} style={{
            position: 'absolute', width: size * p, height: size * p, borderColor: '#ffffff3b', borderWidth: 1, borderRadius: size,
          }} />
        ))}
        <View style={{ width: size * 0.34, height: size * 0.34, borderRadius: size, backgroundColor: color }} />
        <View style={{ width: 4, height: 4, position: 'absolute', borderRadius: 2, backgroundColor: '#fff' }} />
      </View>
    </View>
  )
}

export type Choice = { title: string; detail: string; value?: string; art?: ReactNode }

export type ItemCardGroupProps = Theme & {
  items: readonly Choice[]
  label: string
  selected: number
  onSelect: (index: number) => void
}

export function ItemCardGroup({ items, label, selected, onSelect, ...theme }: ItemCardGroupProps) {
  const c = palette(theme)
  const reveal = useReveal(selected)
  return (
    <View role="radiogroup" accessibilityLabel={label} style={{ gap: 7, width: '100%', maxWidth: 312 }}>
      {items.map(({ title, detail, art, value }, i) => (
        <Pressable key={i} role="radio" aria-checked={selected === i} onPress={() => onSelect(i)}
          style={({ pressed }) => ({
            flexDirection: 'row', gap: 9, alignItems: 'center', borderRadius: c.radius, padding: 10,
            borderWidth: 1.5, borderColor: selected === i ? c.accent : c.line, backgroundColor: pressed ? c.soft : c.surface,
          })}>
          {art}
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ color: c.ink, fontWeight: '600', fontSize: 15 }}>{title}</Text>
            <Text style={{ color: c.muted, fontSize: 13 }}>{detail}</Text>
          </View>
          {!!value && <Text style={{ color: c.ink, fontSize: 13 }}>{value}</Text>}
          <View style={{ width: 19, height: 19, borderRadius: 10, borderWidth: 1.5, borderColor: c.muted, justifyContent: 'center', alignItems: 'center' }}>
            {i === selected && <Animated.View style={[reveal, { width: 11, height: 11, borderRadius: 6, backgroundColor: c.accent }]} />}
          </View>
        </Pressable>
      ))}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [selected, setSelected] = useState(0)
  const items = [
    { title: 'Afterglow', detail: 'Amber', value: '$19', art: <Vinyl color={theme.accent ?? '#ff5425'} size={44} /> },
    { title: 'Moonlit', detail: 'Lilac', value: '$22', art: <Vinyl color="#b692ef" size={44} /> },
    { title: 'Seabed', detail: 'Seafoam', value: '$21', art: <Vinyl color="#74cab6" size={44} /> },
  ]
  return <ItemCardGroup {...theme} label="Records" items={items} selected={selected} onSelect={setSelected} />
}
