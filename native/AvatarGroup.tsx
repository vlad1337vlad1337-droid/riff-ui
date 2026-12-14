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
// https://riffui.com/components/avatar-group/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import type { ImageSourcePropType } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.192 : 0.294
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

function palette({ accent = '#ff5425', dark = false }: Theme) {
  return {
    accent: markColor(accent, dark), dark,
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

// Keep the surrounding controls steady while text wraps or list items change.
function AutoHeight({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion()
  const [height] = useState(() => new Animated.Value(0))
  const [size, setSize] = useState<number>()
  const ready = useRef(false)
  useEffect(() => {
    if (size === undefined) return
    if (reduced || !ready.current) {
      height.setValue(size)
      ready.current = true
      return
    }
    const animation = Animated.timing(height, {
      toValue: size, duration: 190, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [height, size, reduced])
  return (
    <Animated.View style={{ overflow: 'hidden', height: ready.current ? height : undefined }}>
      <View style={{ flexShrink: 0 }} onLayout={e => setSize(Math.ceil(e.nativeEvent.layout.height))}>
        {children}
      </View>
    </Animated.View>
  )
}

export type Person = { name: string; detail?: string; photo?: ImageSourcePropType }

function Portrait({ person, c, size = 44 }: { person: Person; c: ReturnType<typeof palette>; size?: number }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [person.photo])
  const initials = person.name.trim().split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase()
  return (
    <View aria-hidden style={{
      width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
      overflow: 'hidden', backgroundColor: c.soft,
    }}>
      {person.photo && !failed ?
        <Image defaultSource={Platform.OS==='web'&&!Array.isArray(person.photo)?person.photo:undefined} source={person.photo} style={StyleSheet.absoluteFill} onError={() => setFailed(true)} /> :
        <Text style={{ color: c.ink, fontWeight: '700', fontSize: size / 3 }}>{initials}</Text>}
    </View>
  )
}

export type AvatarGroupProps = Theme & {
  people: readonly Person[]
  selected: number
  onSelect: (index: number) => void
  limit?: number
}

export function AvatarGroup({ people, selected, onSelect, limit = 3, ...theme }: AvatarGroupProps) {
  const c = palette(theme)
  const [open, setOpen] = useState(false)
  const reveal = useReveal(selected)
  const count = Math.max(1, Math.min(3, Math.floor(limit)))
  const active = people[selected]
  const indices = people.map((_, i) => i).slice(0, open ? people.length : count)
  if (active && !open && selected >= count) indices[count - 1] = selected
  if (!people.length) return null
  return (
    <View style={{ width: '100%', gap: 12, alignItems: 'center' }}>
      <View style={{ width: '100%', alignItems: 'center' }}>
        <AutoHeight>
          <View style={{ alignSelf: 'center', maxWidth: open ? 224 : 300, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 6 }}>
            {indices.map((i, order) => {
              const person = people[i]!
              return (
                <Pressable key={i} role="button" aria-pressed={i === selected} accessibilityLabel={person.name}
                  onPress={() => onSelect(i)} style={({ pressed }) => ({
                    backgroundColor: c.surface, outlineOffset: -3, borderRadius: 30, padding: 2, marginLeft: order && !open ? -6 : 0,
                    borderWidth: 2, borderColor: i === selected ? c.accent : c.surface, opacity: pressed ? 0.8 : 1,
                  })}>
                  <Portrait person={person} c={c} size={44} />
                </Pressable>
              )
            })}
            {count < people.length && (
              <Pressable role="button" aria-expanded={open} accessibilityLabel={open ? '− Show fewer people' : '+' + (people.length - count) + ' Show everyone'}
                onPress={() => setOpen(v => !v)} style={({ pressed }) => ({
                  width: 52, height: 52, outlineOffset: -3, borderColor: c.surface, borderWidth: 3, borderRadius: 28,
                  marginLeft: open ? 0 : -6, backgroundColor: c.ink, justifyContent: 'center', alignItems: 'center', opacity: pressed ? 0.8 : 1,
                })}>
                <Text style={{ color: c.surface, fontWeight: '600', fontSize: 15 }}>{open ? '−' : '+' + (people.length - count)}</Text>
              </Pressable>
            )}
          </View>
        </AutoHeight>
      </View>
      {active && <Animated.View aria-live="polite" style={[reveal, { gap: 3, alignItems: 'center' }]}>
        <Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>{active.name}</Text>
        {!!active.detail && <Text style={{ color: c.muted, fontSize: 13 }}>{active.detail}</Text>}
      </Animated.View>}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [selected, setSelected] = useState(1)
  const people = [
    { name: 'Anna Cole', detail: 'Product design', photo: previewPhotos[0] ? {uri:previewPhotos[0]} : undefined },
    { name: 'Alex Lee', detail: 'Motion design', photo: previewPhotos[1] ? {uri:previewPhotos[1]} : undefined },
    { name: 'Noah Bell', detail: 'Engineering', photo: previewPhotos[2] ? {uri:previewPhotos[2]} : undefined },
  ]
  return <AvatarGroup {...theme} people={people} limit={2} selected={selected} onSelect={setSelected} />
}

// Optional image URIs in demo order. Empty by default for a portable example.
const previewPhotos: string[] = []
