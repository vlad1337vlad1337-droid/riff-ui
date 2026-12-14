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
// https://riffui.com/components/item-card/

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'
import type { ViewStyle } from 'react-native'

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

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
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

function Stepper({ theme, value, min, max, step = 1, change, label, children }: {
  theme: Theme; value: number; min: number; max: number; step?: number
  change: (value: number) => void; label: string; children: ReactNode
}) {
  const c = palette(theme)
  const button = (direction: 1 | -1) => {
    const disabled = direction > 0 ? value >= max : value <= min
    return (
      <Pressable role="button" disabled={disabled}
        accessibilityLabel={(direction > 0 ? 'Increase ' : 'Decrease ') + label}
        onPress={() => change(Math.max(min, Math.min(max, value + direction * step)))}
        style={({ pressed }) => ({
          width: 44, height: 44, borderRadius: c.radius, alignItems: 'center', justifyContent: 'center',
          backgroundColor: pressed ? c.line : c.soft, opacity: disabled ? 0.4 : 1,
        })}>
        <View aria-hidden style={{ width: 14, height: 2, borderRadius: 2, backgroundColor: c.ink }} />
        {direction > 0 && <View aria-hidden style={{ position: 'absolute', width: 2, height: 14, borderRadius: 2, backgroundColor: c.ink }} />}
      </Pressable>
    )
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {button(-1)}
      <View aria-live="polite" style={{ flex: 1, alignItems: 'center' }}>{children}</View>
      {button(1)}
    </View>
  )
}

export type ItemCardProps = Theme & {
  title: string
  detail: string
  art?: ReactNode
  price: number
  currency?: string
  count: number
  onChange: (count: number) => void
  limit?: number
}

export function ItemCard({ title, detail, art, price, count, onChange, currency = '$', limit = 9, ...theme }: ItemCardProps) {
  const c = palette(theme)
  const reveal = useReveal(count)
  return (
    <View style={card(c)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {art}
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: c.ink, fontWeight: '700', fontSize: 17, letterSpacing: -0.4 }}>{title}</Text>
          <Text style={{ color: c.muted, fontSize: 13 }}>{detail}</Text>
          <Text style={{ color: c.ink, fontSize: 14 }}>{currency}{(price / 100).toFixed(2)}</Text>
        </View>
      </View>
      <Stepper theme={theme} label="quantity" value={count} min={0} max={limit} change={onChange}>
        <Text style={{ color: c.ink, fontWeight: '600', fontVariant: ['tabular-nums'], fontSize: 18 }}>{count}</Text>
      </Stepper>
      <View style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 12, flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ color: c.muted, fontSize: 14, flex: 1 }}>Subtotal</Text>
        <Animated.Text aria-live="polite" style={[reveal, { color: c.ink, fontWeight: '700', fontSize: 19, fontVariant: ['tabular-nums'] }]}>{currency}{(price * count / 100).toFixed(2)}</Animated.Text>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [count, setCount] = useState(1)
  return <ItemCard {...theme} title="East Loop" detail="12″ vinyl" price={2400}
    art={<Vinyl size={76} color={theme.accent ?? '#ff5425'} />} count={count} onChange={setCount} />
}
