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

// Category: AI
// https://riffui.com/components/chat-list-view/

import { useEffect, useRef, useState } from 'react'
import { Image, AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.23 : 0.25
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent: markColor(accent, dark), radius,
    text: dark ? '#f6f6f7' : '#171719',
    muted: dark ? '#c1c1c5' : '#606067',
    line: dark ? '#4a4a50' : '#dddddf',
    input: dark ? '#898991' : '#88888e',
    focus: dark ? '#d2d2d7' : '#46464a',
    surface: dark ? '#252527' : '#fff',
    soft: dark ? '#343438' : '#f1f1f3',
    danger: dark ? '#ffa8a2' : '#ad2921',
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
  const [progress] = useState(() => new Animated.Value(1))
  const previous = useRef(key)
  useEffect(() => {
    const changed = key !== previous.current
    previous.current = key
    if (!changed || reduced) return progress.setValue(1)
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 180, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [key, progress, reduced])
  return {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
  }
}

export type Thread = { id: string; title: string; time: string; preview: string; unread?: boolean; photo?: string }

export type ChatListViewProps = Theme & {
  fit?: boolean
  items: readonly Thread[]
  value: string
  onChange: (id: string) => void
}

export function ChatListView({ items, value, onChange, fit = false, ...theme }: ChatListViewProps) {
  const c = palette(theme)
  const reveal = useReveal(value)
  return (
    <View style={[s.card, {
      maxWidth: fit ? undefined : 312, padding: 6, backgroundColor: c.surface, borderRadius: c.radius + 5, borderColor: c.line,
    }]}>
      <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false} style={{ maxHeight: 238, flexGrow: 0 }}>
        {!items.length && <Text style={[s.small, { color: c.muted, padding: 10 }]}>No conversations yet.</Text>}
        {items.map(item => {
          const active = item.id === value
          return (
            <Pressable
              key={item.id} role="button" aria-pressed={active}
              onPress={() => onChange(item.id)}
              style={({ pressed }) => [s.item, {
                backgroundColor: active || pressed ? c.soft : 'transparent', borderRadius: c.radius,
              }]}
            >
              {active && <Animated.View style={[s.marker, reveal, { backgroundColor: c.accent }]} />}
              <View style={[s.row, {gap:9}]}>
                {item.photo && <Portrait uri={item.photo} size={34}/>}
                <View style={[s.fill, {gap:4}]}>
                  <View style={[s.row, {gap:6}]}>
                    <Text numberOfLines={1} style={[s.label, s.fill, {color:c.text}]}>{item.title}</Text>
                    <Text style={[s.tiny, s.digits, {color:c.muted}]}>{item.time}</Text>
                  </View>
                  <View style={[s.row, {gap:6}]}>
                    {item.unread && <View accessible accessibilityLabel="Unread" style={[s.dot,{backgroundColor:c.accent}]}/>}
                    <Text numberOfLines={1} style={[s.small,{color:c.muted}]}>{item.preview}</Text>
                  </View>
                </View>
              </View>
            </Pressable>
          )
        })}
      </ScrollView>
    </View>
  )
}

export function examplePortrait(index: number): string | undefined {
  return previewPhotos[index]
}

export function Example(theme: Theme = {}) {
  const [selected, select] = useState('a')
  const [threads, update] = useState([
    { id: 'a', title: 'Anna Cole', photo: examplePortrait(0), preview: 'The train leaves at 9.', time: '10:24' },
    { id: 'b', title: 'Alex Lee', photo: examplePortrait(1), preview: 'Three ideas to try', time: '09:16', unread: true },
    { id: 'c', title: 'Noah Bell', photo: examplePortrait(2), preview: 'Museum on Friday?', time: 'Mon' },
  ])
  return (
    <ChatListView
      {...theme}
      value={selected}
      items={threads}
      onChange={id => {
        select(id)
        update(rows => rows.map(row => row.id === id ? { ...row, unread: false } : row))
      }}
    />
  )
}

const s = StyleSheet.create({
  card: { width: '100%', borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  dot: { width: 6, height: 6, borderRadius: 4 },
  item: { gap: 5, justifyContent: 'center', minHeight: 65, paddingHorizontal: 10, paddingVertical: 11 },
  marker: { position: 'absolute', left: 0, height: 19, width: 3, borderRadius: 3 },
})

// Fixed dimensions keep each row stable, even if a portrait is missing or fails.
function Portrait({uri, size=38, radius=size/2}: {uri?: string; size?: number; radius?: number}) {
  const [unavailable, setUnavailable] = useState<string>()
  const shape = {width:size, height:size, borderRadius:radius}
  return <View aria-hidden pointerEvents="none" style={{...shape, overflow:'hidden', backgroundColor:'#ddd8fa', alignItems:'center'}}>
    {uri && uri !== unavailable ?
      <Image key={uri} source={{uri}} defaultSource={Platform.OS==='web'?{uri}:undefined}
        style={shape} resizeMode="cover" onError={()=>setUnavailable(uri)}/> :
      <>
        <View style={{marginTop:size*.19, width:size*.34, height:size*.34, borderRadius:size, backgroundColor:'#423665'}}/>
        <View style={{marginTop:size*.07, width:size*.72, height:size*.78, borderRadius:size, backgroundColor:'#423665'}}/>
      </>}
  </View>
}

// Optional image URIs in demo order. Empty by default for a portable example.
const previewPhotos: string[] = []
