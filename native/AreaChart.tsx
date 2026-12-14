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

// Category: Charts
// https://riffui.com/components/area-chart/

import { createElement, useId, useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import type { ViewStyle } from 'react-native'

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

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

type Point = { x: number; y: number }

// Join two coordinates with a rounded native view, rotating around its midpoint.
function Stroke({ a, b, color, size = 2 }: { a: Point; b: Point; color: string; size?: number }) {
  const dx = b.x - a.x, dy = b.y - a.y
  const length = Math.round((Math.hypot(dx, dy) + size * 0.6) * 1000) / 1000
  return <View style={{
    position: 'absolute', width: length, height: size, borderRadius: size / 2,
    left: (a.x + b.x - length) / 2, top: (a.y + b.y - size) / 2,
    transform: [{ rotate: Math.atan2(dy, dx).toFixed(5) + 'rad' }], backgroundColor: color,
  }} />
}

export type Reading = { label: string; value: number }

export type AreaChartProps = Theme & {
  title: string
  data: readonly Reading[]
  fit?: boolean
  plotHeight?: number
  unit?: string
  selected: number
  onSelect: (index: number) => void
}

// Sample a smooth curve between readings without overshooting either value.
function smooth(points: Point[]) {
  const result: Point[] = []
  points.forEach((p, index) => {
    const next = points[index + 1]
    result.push(p)
    if (!next) return
    for (let i = 1; i < 7; i++) {
      const t = i / 7
      result.push({ x: p.x + (next.x - p.x) * t, y: p.y + (next.y - p.y) * t * t * (3 - 2 * t) })
    }
  })
  return result
}

export function AreaChart({ title, data, selected, onSelect, unit, fit=false, plotHeight=98, ...theme }: AreaChartProps) {
  const c = palette(theme)
  const gradient = useId().replace(/[^a-zA-Z0-9_-]/g,'')
  const [width, setWidth] = useState(238)
  const origin = 9
  const step = width / Math.max(data.length, 1)
  const index = Math.max(0, Math.min(data.length - 1, selected))
  const reveal = useReveal(index)
  const active = data[index]
  if (!active) return <View style={card(c)}><Text style={{ color: c.muted }}>No readings</Text></View>
  const format = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 }) + (unit ? ' ' + unit : '')
  const maximum = Math.max(1, ...data.map(d => d.value))
  const points = data.map((d, i) => ({
    x: (i + 0.5) * step, y: origin + plotHeight * (1 - Math.max(0, d.value) / maximum),
  }))
  const curve = smooth(points)
  const path = Platform.OS==='web'&&points.length>1 ? points.slice(1).reduce((d, p, i) => {
    const a=points[i], mid=(a.x+p.x)/2
    return d+' C'+mid+' '+a.y+' '+mid+' '+p.y+' '+p.x+' '+p.y
  },'M'+points[0].x+' '+points[0].y) : ''
  return (
    <View style={[card(c), { gap: 7 }, fit&&{maxWidth:'100%'}]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 15, color: c.ink, fontWeight: '600', letterSpacing: -0.3, flex: 1 }}>{title}</Text>
        <Text style={{ fontSize: 12, color: c.muted }}>{active.label}</Text>
      </View>
      <Animated.Text accessibilityLiveRegion="polite" style={[reveal, { color: c.ink, fontSize: 28, fontWeight: '700', letterSpacing: -1.1 }]}>
        {format(active.value)}
      </Animated.Text>
      <View style={{ height: plotHeight + 42, overflow: 'hidden' }}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        {[0, 0.5, 1].map(fraction => (
          <View key={fraction} aria-hidden style={{
            position: 'absolute', top: origin + plotHeight * fraction, height: 1, left: 0, right: 0, backgroundColor: c.line,
          }} />
        ))}
        <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
          {!!path && createElement('svg', {width:'100%',height:'100%',style:{pointerEvents:'none'}},
            createElement('defs', null,
              createElement('linearGradient',{id:gradient,x1:0,x2:0,y1:0,y2:1},
                createElement('stop',{offset:'0%',stopColor:c.accent,stopOpacity:.32}),
                createElement('stop',{offset:'100%',stopColor:c.accent,stopOpacity:.02}))),
            createElement('path',{d:path+' V'+(origin+plotHeight)+' H'+points[0].x+' Z',fill:'url(#'+gradient+')'}),
            createElement('path',{d:path,stroke:c.accent,strokeWidth:3,strokeLinecap:'round',fill:'none'}))}
          {!path && curve.slice(1).map((b, i) => {
            const a = curve[i]!
            const height = origin + plotHeight - (a.y + b.y) / 2
            return (
              <View key={i} style={{
                position: 'absolute', top: origin + plotHeight - height, height,
                left: a.x, width: Math.max(0.5, b.x - a.x), backgroundColor: c.accent, opacity: 0.2,
              }} />
            )
          })}
        </View>
        <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
          {!path && curve.slice(1).map((end, i) => (
            <Stroke key={i} a={curve[i]!} b={end} size={2.8} color={c.accent} />
          ))}
          {points.map((point, i) => {
            const size = i === index ? 12 : 0
            return size ? <View key={i} style={{
              position: 'absolute', left: point.x - size / 2, top: point.y - size / 2, width: size, height: size,
              borderRadius: size / 2, borderWidth: i === index ? 3.5 : 2, borderColor: c.accent, backgroundColor: c.surface,
            }} /> : null
          })}
        </View>
        <View role="radiogroup" accessibilityLabel={title} style={{ flexDirection: 'row', flex: 1 }}>
          {data.map((d, i) => (
            <Pressable role="radio" key={i} aria-checked={i === index}
              accessibilityLabel={d.label + ', ' + format(d.value)}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}
              onPress={() => onSelect(i)}>
              <Text style={{ fontSize: 12, color: i === index ? c.ink : c.muted, fontWeight: i === index ? '700' : '400' }}>
                {step < 30 ? d.label.slice(0, 1) : step < 55 ? d.label.slice(0, 3) : d.label}
              </Text>
              <View style={{ width: 10, height: 3, borderRadius: 2, marginTop: 4, backgroundColor: i === index ? c.accent : 'transparent' }} />
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [index, set] = useState(5)
  const readings = [8240, 14150, 11700, 18360, 14520, 20270, 17150]
  const data = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => ({
    label, value: readings[i]!,
  }))
  return <AreaChart {...theme} title="Total streams" data={data}
    selected={index} onSelect={set} />
}
