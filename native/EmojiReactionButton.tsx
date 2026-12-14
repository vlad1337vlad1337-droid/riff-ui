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

// Category: Actions
// https://riffui.com/components/emoji-reaction-button/

import * as React from 'react'
import { Image, AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function colors({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fafafa' : '#171717',
    muted: dark ? '#bcbcbc' : '#636367',
    surface: dark ? '#202020' : '#fff',
    soft: dark ? '#363639' : '#f1f1f3',
    line: dark ? '#424245' : '#e5e5e7',
  }
}

function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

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
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
    }
    let live = true
    const update = (value: boolean) => { if (live) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    return () => { live = false; sub.remove() }
  }, [])
  return reduced
}

function useTween(value: number, duration = 180, layout = false) {
  const reduced = useReducedMotion()
  const [mix] = React.useState(() => new Animated.Value(value))
  React.useEffect(() => {
    if (reduced) {
      mix.setValue(value)
      return
    }
    const transition = Animated.timing(mix, {
      toValue: value, duration, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web' && !layout,
    })
    transition.start()
    return () => transition.stop()
  }, [value, mix, duration, reduced, layout])
  return mix
}

export type EmojiReactionButtonProps = Theme & {
  emoji: string
  label: string
  count: number
  active: boolean
  onChange: (active: boolean) => void
}

export function EmojiReactionButton({ emoji, label, count, active, onChange, ...theme }: EmojiReactionButtonProps) {
  const c = colors(theme)
  const [hover, setHover] = React.useState(false)
  const ink = active ? inkOn(c.accent) : c.ink
  const progress = useTween(active ? 1 : 0, 235)
  return (
    <Pressable role="checkbox" aria-checked={active} accessibilityLabel={label + ', ' + count}
      onPress={() => onChange(!active)} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)}
      style={{ minWidth: 48, minHeight: 44, outlineColor: c.ink, justifyContent: 'center', borderRadius: c.radius }}>
      {({ pressed }) => (
        <View style={[s.row, {
          minHeight: 29, paddingHorizontal: 9, gap: 4, borderRadius: Math.min(16, c.radius + 3),
          backgroundColor: hover || pressed ? c.line : c.soft, overflow: 'hidden',
        }]}>
          <Animated.View style={[StyleSheet.absoluteFill, {
            opacity: progress, backgroundColor: c.accent,
          }]} />
          <Animated.Text style={{ color: ink, fontSize: 15, lineHeight: 21, transform: [{
            scale: progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1.18, 1] }),
          }] }}>{emoji}</Animated.Text>
          <Text style={{ color: ink, fontSize: 12, fontWeight: '700',
            fontVariant: ['tabular-nums'], minWidth: 8, textAlign: 'center' }}>{count}</Text>
        </View>
      )}
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [mine, setMine] = React.useState(['Fire'])
  return (
    <View style={{ width: '100%', maxWidth: 252 }}>
      <View style={[s.pad, { backgroundColor: c.surface, borderRadius: c.radius, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: c.line, gap: 3, paddingBottom: 4 }]}>
        <View style={[s.row,{marginBottom:6}]}>
          <Portrait uri={previewPhotos[0]} size={30}/>
          <Text style={[s.label, { color: c.ink }]}>Alex Lee</Text>
        </View>
        <Text style={[s.body, { color: c.ink }]}>The first mix is ready!</Text>
        <View style={[s.row, { flexWrap: 'wrap', gap: 4 }]}>
          {([['🔥', 'Fire', 6], ['❤️', 'Love', 3], ['👏', 'Clap', 2]] as const).map(([emoji, label, total]) => (
            <EmojiReactionButton key={label} {...theme} emoji={emoji} label={label}
              active={mine.includes(label)} count={total + Number(mine.includes(label))}
              onChange={next => setMine(next ? [...mine, label] : mine.filter(x => x !== label))} />
          ))}
        </View>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  pad: { padding: 15, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 21 },
})

// Fixed dimensions keep each row stable, even if a portrait is missing or fails.
function Portrait({uri, size=38, radius=size/2}: {uri?: string; size?: number; radius?: number}) {
  const [unavailable, setUnavailable] = React.useState<string>()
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
