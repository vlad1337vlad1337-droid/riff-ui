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

// Category: Feedback
// https://riffui.com/components/skeleton-group/

import { useEffect, useState, type ReactNode } from 'react'
import { Image, AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'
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

function usePulse(active: boolean) {
  const reduced = useReducedMotion()
  const [opacity] = useState(() => new Animated.Value(1))
  useEffect(() => {
    if (!active || reduced) {
      opacity.setValue(1)
      return
    }
    const cycle = Animated.loop(Animated.sequence([0.38, 1].map(toValue => Animated.timing(opacity, {
      toValue, duration: 710, easing: Easing.inOut(Easing.sin), isInteraction: false, useNativeDriver: Platform.OS !== 'web',
    }))))
    cycle.start()
    return () => cycle.stop()
  }, [active, opacity, reduced])
  return opacity
}

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

function Action({ label, press, theme }: { label: string; press: () => void; theme: Theme }) {
  const c = palette(theme)
  return (
    <Pressable role="button" onPress={press} style={({ pressed }) => ({
      minHeight: 44, minWidth: 144, paddingHorizontal: 16, alignSelf: 'center', justifyContent: 'center',
      borderRadius: c.radius, backgroundColor: c.ink, opacity: pressed ? 0.8 : 1,
    })}>
      <Text style={{ color: c.surface, fontSize: 14, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
    </Pressable>
  )
}

export type SkeletonGroupProps = Theme & {
  loading: boolean
  children?: ReactNode
  label?: string
  lines?: readonly number[]
  avatar?: boolean
}

export function SkeletonGroup({ loading, children, label = 'Loading', lines = [64, 100, 78], avatar = true, ...theme }: SkeletonGroupProps) {
  const c = palette(theme)
  const opacity = usePulse(loading)
  if (!loading) return <>{children}</>
  return (
    <Animated.View accessible accessibilityLabel={label} aria-busy role="status"
      style={{ opacity, width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {avatar && <View style={{ width: 48, height: 48, backgroundColor: c.line, borderRadius: 24 }} />}
      <View style={{ flex: 1, gap: 7 }}>
        {lines.map((percent, i) => (
          <View key={i} style={{
            width: (Math.min(100, Math.max(0, percent)) + '%') as `${number}%`, height: i ? 10 : 14,
            borderRadius: c.radius, backgroundColor: c.line, overflow: 'hidden',
          }}>
            <View style={{ flex: 1, backgroundColor: c.accent, opacity: i ? 0.04 : 0.12 }} />
          </View>
        ))}
      </View>
    </Animated.View>
  )
}

export function Example(theme: Theme = {}) {
  const [loading, set] = useState(true)
  const c = palette(theme)
  return (
    <View style={card(c)}>
      <SkeletonGroup {...theme} loading={loading}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
          <Portrait uri={previewPhotos[0]} size={48}/>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.ink, fontSize: 15, fontWeight: '700' }}>Anna Cole</Text>
            <Text style={{ color: c.muted, fontSize: 13 }}>Product designer</Text>
          </View>
        </View>
      </SkeletonGroup>
      <Action label={loading ? 'Reveal content' : 'Show loading'} press={() => set(!loading)} theme={theme} />
    </View>
  )
}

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
