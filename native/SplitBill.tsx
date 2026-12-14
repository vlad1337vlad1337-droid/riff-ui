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
// https://riffui.com/components/split-bill/

import * as React from 'react'
import {
  AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, TextInput, View,
  type ImageSourcePropType,
} from 'react-native'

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
export type Guest = { id: string; name: string; photo?: ImageSourcePropType }
export type Split = {
  subtotalCents: number
  tipPercent: number
  tipCents: number
  totalCents: number
  shares: { id: string; cents: number }[]
}
export type SplitBillProps = Theme & {
  guests: readonly Guest[]
  defaultSubtotalCents?: number
  onChange?: (split: Split) => void
}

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

// A black or white foreground always reaches 4.5:1 on a solid six-digit hex color.
function foreground(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const s = parseInt(hex.slice(i, i + 2), 16) / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

const tips = [0, 10, 15, 20]
const format = (cents: number) => '$' + (cents / 100).toFixed(2)

// Give leftover pennies to the first guests. Shares always sum to the total.
export function splitAmount(subtotalCents: number, tipPercent: number, ids: readonly string[]): Split {
  const tipCents = Math.round(subtotalCents * tipPercent / 100)
  const totalCents = subtotalCents + tipCents
  const each = ids.length ? Math.floor(totalCents / ids.length) : 0
  return {
    subtotalCents, tipPercent, tipCents, totalCents,
    shares: ids.map((id, i) => ({ id, cents: each + (i < totalCents % ids.length ? 1 : 0) })),
  }
}

function Share({ guest, cents, accent, surface, ink, muted, motion, toggle, locked }: {
  guest: Guest; cents?: number; accent: string; surface: string; ink: string; muted: string
  motion: boolean; toggle: () => void; locked: boolean
}) {
  const selected = cents !== undefined
  const [mix] = React.useState(() => new Animated.Value(selected ? 1 : 0))
  React.useEffect(() => {
    const target = selected ? 1 : 0
    if (!motion) return mix.setValue(target)
    const animation = Animated.timing(mix, {
      toValue: target, duration: 150, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [selected, mix, motion])

  return (
    <Pressable
      role="checkbox" {...spaceKey} aria-checked={selected} disabled={locked}
      accessibilityLabel={guest.name + (selected ? ', ' + format(cents) : ', excluded')}
      onPress={toggle}
      style={({ pressed, hovered }: TouchState) => [s.guest, {
        borderRadius: 12, outlineColor: ink,
        backgroundColor: !locked && (pressed || hovered) ? ink + '0b' : 'transparent',
      }]}
    >
      <Animated.View style={[s.ring, {
        borderColor: selected ? accent : 'transparent',
        transform: [{ scale: mix.interpolate({ inputRange: [0, 1], outputRange: [0.87, 1] }) }],
      }]}>
        <View aria-hidden style={[s.avatar, { backgroundColor: ink, opacity: selected ? 1 : 0.55 }]}>
          <Text style={{ color: surface, fontWeight: '700' }}>{guest.name.charAt(0).toUpperCase()}</Text>
          {guest.photo && <Image source={guest.photo} resizeMode="cover" style={StyleSheet.absoluteFill} />}
        </View>
        <Animated.View style={[s.badge, {
          backgroundColor: accent, borderColor: surface, opacity: mix, transform: [{ scale: mix }],
        }]}>
          <View style={[s.check, { borderColor: foreground(accent) }]} />
        </Animated.View>
      </Animated.View>
      <Text style={[s.label, { color: muted, textAlign: 'center' }]}>{guest.name}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[s.share, {
        color: selected ? ink : muted, fontSize: selected && cents >= 100000 ? 12 : 13,
      }]}>
        {selected ? format(cents) : '–'}
      </Text>
    </Pressable>
  )
}

export function SplitBill({
  guests, defaultSubtotalCents = 8400, onChange,
  accent = '#ff5425', dark = false, radius = 14,
}: SplitBillProps) {
  const [draft, setDraft] = React.useState(() => (Math.max(0, Math.min(99999, defaultSubtotalCents)) / 100).toFixed(2))
  const [focused, focus] = React.useState(false)
  const [tip, setTip] = React.useState(15)
  const [excluded, exclude] = React.useState<string[]>([])
  const motion = useMotionAllowed()
  const surface = dark ? '#202020' : '#fff'
  const ink = dark ? '#fafafa' : '#171717'
  const muted = dark ? '#c1c1c1' : '#636363'
  const edge = dark ? '#404040' : '#e5e5e5'
  const soft = dark ? '#323232' : '#f3f3f4'
  const subtotal = Math.round((Number(draft) || 0) * 100)
  const all = guests.map(guest => guest.id)
  const included = all.filter(id => !excluded.includes(id))
  const active = included.length ? included : all
  const result = splitAmount(subtotal, tip, active)

  function toggle(id: string) {
    const next = active.includes(id) ? active.filter(value => value !== id) : [...active, id]
    if (!next.length) return
    const ordered = all.filter(value => next.includes(value))
    exclude(all.filter(value => !next.includes(value)))
    onChange?.(splitAmount(subtotal, tip, ordered))
  }

  return (
    <View style={[s.card, { backgroundColor: surface, borderColor: edge, borderRadius: radius }]}>
      <View style={s.row}>
        <Text style={[s.title, { color: ink }]}>Split bill</Text>
        <View style={[s.input, { boxShadow: focused ? '0 0 0 3px ' + ink + '1c' : undefined, borderWidth: 1, borderColor: focused ? ink : 'transparent', backgroundColor: soft, borderRadius: Math.min(12, radius) }]}>
          <Text style={[s.currency, { color: muted }]}>$</Text>
          <TextInput
            accessibilityLabel="Bill before tip in dollars"
            keyboardType="decimal-pad" inputMode="decimal" selectTextOnFocus
            value={draft} placeholder="0.00" placeholderTextColor={muted}
            onChangeText={value => {
              const clean = value.replace(',', '.')
              if (!/^\d{0,3}(\.\d{0,2})?$/.test(clean)) return
              setDraft(clean)
              onChange?.(splitAmount(Math.round((Number(clean) || 0) * 100), tip, active))
            }}
            onFocus={() => focus(true)}
            onBlur={() => { focus(false); setDraft((subtotal / 100).toFixed(2)) }}
            style={[s.amount, { color: ink, outlineWidth: 0 }]}
          />
        </View>
      </View>
      {!guests.length ? <Text style={[s.label, { color: muted }]}>Add guests to split the bill.</Text> : (
        <>
          <View style={s.guests}>
            {guests.map(guest => (
              <Share
                key={guest.id} guest={guest} motion={motion} toggle={() => toggle(guest.id)}
                locked={active.length === 1 && active[0] === guest.id}
                cents={result.shares.find(share => share.id === guest.id)?.cents}
                accent={accent} surface={surface} ink={ink} muted={muted}
              />
            ))}
          </View>
          <View style={s.row}>
            <Text style={[s.label, { color: ink, fontWeight: '600' }]}>Tip</Text>
            <Text style={[s.label, { color: muted }]}>{format(result.tipCents)}</Text>
          </View>
          <View role="radiogroup" accessibilityLabel="Tip" style={[s.tips, { backgroundColor: soft, borderRadius: radius }]}>
            {tips.map(value => (
              <Pressable
                key={value} role="radio" {...spaceKey} aria-checked={value === tip}
                accessibilityLabel={value + '% tip'}
                onPress={() => {
                  setTip(value)
                  onChange?.(splitAmount(subtotal, value, active))
                }}
                style={({ pressed, hovered }: TouchState) => [s.tip, {
                  borderRadius: Math.max(0, radius - 3),
                  backgroundColor: value === tip ? accent : pressed || hovered ? surface : 'transparent',
                  outlineColor: value === tip ? foreground(accent) : ink, outlineOffset: -3,
                }]}
              >
                <Text style={[s.percent, { color: value === tip ? foreground(accent) : ink }]}>{value}%</Text>
                {value === tip && <View style={[s.tick, { backgroundColor: foreground(accent) }]} />}
              </Pressable>
            ))}
          </View>
          <View accessibilityLiveRegion="polite" style={[s.row, s.footer]}>
            <Text style={[s.label, { color: muted }]}>Total for {active.length}</Text>
            <Text style={[s.total, { color: ink }]}>{format(result.totalCents)}</Text>
          </View>
        </>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const friends = ['Anna', 'Alex', 'Noah'].map((name,i) => ({
    name, id: name,
    photo: previewPhotos[i] ? {uri:previewPhotos[i]} : undefined,
  }))
  return <SplitBill {...theme} defaultSubtotalCents={8400} guests={friends} />
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, alignSelf: 'center', padding: 14, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  title: { fontSize: 18, fontWeight: '700', letterSpacing: -0.5 },
  input: { flexDirection: 'row', alignItems: 'center', paddingLeft: 9, minHeight: 40 },
  currency: { fontWeight: '600', fontSize: 15 },
  amount: { width: 73, minHeight: 42, fontWeight: '600', fontSize: 16, padding: 0, paddingHorizontal: 3, letterSpacing: -0.35 },
  guests: { flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap', rowGap: 8, marginTop: 12, marginBottom: 14 },
  guest: { alignItems: 'center', gap: 3, flex: 1, minWidth: 60 },
  ring: { width: 52, height: 52, borderWidth: 2, padding: 2, borderRadius: 26, marginBottom: 2 },
  avatar: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', right: -3, bottom: -3, borderWidth: 2, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  check: { width: 8, height: 5, marginTop: -1, borderLeftWidth: 1.8, borderBottomWidth: 1.8, transform: [{ rotate: '-45deg' }] },
  label: { fontVariant: ['tabular-nums'], fontSize: 13, fontWeight: '500', letterSpacing: -0.25 },
  share: { fontVariant: ['tabular-nums'], lineHeight: 18, fontWeight: '700', letterSpacing: -0.42, textAlign: 'center' },
  tips: { flexDirection: 'row', marginTop: 6, padding: 3 },
  tip: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  percent: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  tick: { position: 'absolute', bottom: 4, height: 2, width: 9, borderRadius: 1 },
  footer: { marginTop: 10 },
  total: { fontSize: 20, fontWeight: '700', letterSpacing: -0.65, fontVariant: ['tabular-nums'] },
})

// Optional image URIs in demo order. Empty by default for a portable example.
const previewPhotos: string[] = []
