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
// https://riffui.com/components/hover-card/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import type { ImageSourcePropType, ViewStyle } from 'react-native'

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

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

// Measure the natural height before expanding and keep the content mounted until collapse finishes.
function Details({ open, children }: { open: boolean; children: React.ReactNode }) {
  const reduced = useReducedMotion()
  const [mounted, mount] = useState(open)
  const [size, measure] = useState(0)
  const [height] = useState(() => new Animated.Value(0))
  const first = useRef(open)
  useEffect(() => {
    if (open && !mounted) { mount(true); return }
    const target = open ? size : 0
    if (reduced || first.current) {
      height.setValue(target)
      if (size || !open) first.current = false
      if (!open) mount(false)
      return
    }
    const anim = Animated.timing(height, {
      toValue: target, duration: open ? 205 : 145, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    anim.start(({ finished }) => { if (!open && finished) mount(false) })
    return () => anim.stop()
  }, [height, mounted, open, reduced, size])
  if (!mounted) return null
  return (
    <Animated.View aria-hidden={!open} pointerEvents={open ? 'auto' : 'none'}
      style={{ overflow: 'hidden', height: first.current && open ? undefined : height }}>
      <View onLayout={e => measure(Math.ceil(e.nativeEvent.layout.height))} style={{ flexShrink: 0 }}>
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
        <Image source={person.photo} style={StyleSheet.absoluteFill} onError={() => setFailed(true)} /> :
        <Text style={{ color: c.ink, fontWeight: '700', fontSize: size / 3 }}>{initials}</Text>}
    </View>
  )
}

export type HoverCardProps = Theme & {
  person: Person
  bio: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function HoverCard({ person, bio, open, onOpenChange, ...theme }: HoverCardProps) {
  const c = palette(theme)
  const [hover, setHover] = useState(false)
  const [focused, setFocused] = useState(false)
  const [dismissed, dismiss] = useState(false)
  const visible = open || (!dismissed && (hover || focused))
  function activate() {
    dismiss(open)
    onOpenChange(!open)
  }
  return (
    <Pressable role="button" aria-expanded={visible} aria-pressed={open}
      accessibilityHint={open ? "Close profile" : "Pin profile"}
      onPress={activate} onHoverIn={() => { setHover(true); dismiss(false) }}
      onHoverOut={() => setHover(false)} onFocus={() => { setFocused(true); dismiss(false) }}
      onBlur={() => setFocused(false)} style={({ pressed }) => [card(c), { opacity: pressed ? 0.9 : 1, gap: 0 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Portrait person={person} c={c} size={48} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontSize: 16, color: c.ink, fontWeight: '600' }}>{person.name}</Text>
          {!!person.detail && <Text style={{ fontSize: 13, color: c.muted }}>{person.detail}</Text>}
        </View>
        <View aria-hidden style={{ width: 10, height: 10, borderWidth: 2, borderColor: c.accent, borderRadius: 5, backgroundColor: open ? c.accent : c.surface }} />
      </View>
      <Details open={visible}>
        <View style={{ gap: 10, marginTop: 12, borderTopColor: c.line, borderTopWidth: 1, paddingTop: 12 }}>
          <Text style={{ color: c.ink, fontSize: 14, lineHeight: 20 }}>{bio}</Text>
          <Text style={{ color: c.muted, fontSize: 13 }}>{open ? 'Pinned · Tap to close' : 'Tap to pin'}</Text>
        </View>
      </Details>
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const [open, setOpen] = useState(false)
  return (
    <HoverCard {...theme} person={{ name: 'Noah Bell', detail: 'Designer', photo: previewPhotos[0] ? {uri:previewPhotos[0]} : undefined }}
      bio="I design mobile tools for musicians. Currently exploring sound and typography."
      open={open} onOpenChange={setOpen} />
  )
}

// Optional image URIs in demo order. Empty by default for a portable example.
const previewPhotos: string[] = []
