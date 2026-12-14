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
// https://riffui.com/components/kpi-group/

import { createElement, useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'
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

export type Metric = {
  label: string
  values: readonly number[]
  unit?: string
  summary?: string
}

function History({ metric, c }: { metric: Metric; c: ReturnType<typeof palette> }) {
  const [width, setWidth] = useState(180)
  const values = metric.values.slice(-40)
  const lo = Math.min(...values), hi = Math.max(...values)
  const points = values.map((value, i) => ({
    x: 7 + (width - 14) * i / Math.max(1, values.length - 1),
    y: hi === lo ? 35 : 62 - (value - lo) / (hi - lo) * 54,
  }))
  const last = points[points.length - 1]
  return (
    <View aria-hidden onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height: 70 }}>
      {[8, 35, 62].map(top => <View key={top} style={{ top, height: 1, width: '100%', backgroundColor: c.line, position: 'absolute' }} />)}
      {points.slice(1).map((p, i) => <Stroke key={i} a={points[i]!} b={p} color={c.accent} size={3} />)}
      {last && <View style={{
        position: 'absolute', top: last.y - 6, left: last.x - 6, width: 12, height: 12,
        borderRadius: 6, borderWidth: 3, backgroundColor: c.surface, borderColor: c.ink,
      }} />}
    </View>
  )
}

function showValue(metric: Metric) {
  const value = metric.values[metric.values.length - 1]
  return value == null ? '—' : value + (metric.unit || '')
}

// A summary card keeps its own sparkline so comparisons survive changes of selection.
function Summary({metric, active, select, c}: {metric:Metric; active:boolean; select:()=>void; c:ReturnType<typeof palette>}) {
  const [width, measure] = useState(0)
  const roomy = width>=195
  const large = width>=126
  const values = metric.values.slice(-18)
  const lo = Math.min(...values), span = Math.max(1,Math.max(...values)-lo)
  const color = active ? c.surface : c.ink
  const value = metric.summary ?? showValue(metric)
  const chartWidth = Math.min(87, Math.max(54, width * .28))
  const remaining = width - (large?38:18) - (roomy?chartWidth+7:0)
  const readable = large?Math.min(31,Math.max(24,width*.13)):Math.min(22,Math.max(13,width*.177))
  const fontSize = Math.min(readable,Math.max(12,remaining/(Math.max(1,value.length)*.6)))
  const points = values.map((value,i)=>({x:i*(chartWidth-7)/Math.max(1,values.length-1)+3.5, y:31-(value-lo)/span*27}))
  const stroke = active?markColor(c.accent,!c.dark):c.muted
  const path = Platform.OS==='web'&&points.length>1 ? points.slice(1).reduce((d, p, i) => {
    const a=points[i], mid=(a.x+p.x)/2
    return d+' C'+mid+' '+a.y+' '+mid+' '+p.y+' '+p.x+' '+p.y
  },'M'+points[0].x+' '+points[0].y) : ''
  return <Pressable role="button" aria-pressed={active} onPress={select}
    onLayout={e=>measure(e.nativeEvent.layout.width)}
    style={({pressed})=>({
      flex:1, minWidth:0, opacity:pressed?.82:1,
      backgroundColor:active?c.ink:c.surface, borderRadius:large?c.radius:12, borderWidth:1,
      borderColor:active?c.ink:c.line, padding:large?18:8, gap:large?10:4,
    })}>
    <Text style={{fontWeight:'500',color:active?color:c.muted,fontSize:large?14:12}}>{metric.label}</Text>
    <View style={{flexDirection:roomy?'row':'column',alignItems:roomy?'center':'flex-start',gap:7,justifyContent:'space-between'}}>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.78} style={{
        flexShrink:1, color, fontSize,
        lineHeight:large?36:24, letterSpacing:large?-1:-.5, fontWeight:'700', fontVariant:['tabular-nums']
      }}>{value}</Text>
      {roomy&&<View aria-hidden style={{width:chartWidth,height:35}}>
        {path?createElement('svg',{width:'100%',height:'100%',style:{pointerEvents:'none'}},
          createElement('path',{d:path,stroke,strokeWidth:2.4,strokeLinecap:'round',fill:'none'}))
          :points.slice(1).map((b,i)=><Stroke key={i} a={points[i]} b={b} color={stroke} size={2.2}/>)}
      </View>}
    </View>
  </Pressable>
}

export type KPIGroupProps = Theme & {
  summary?: boolean
  metrics: readonly Metric[]
  selected: number
  onSelect: (index: number) => void
}

export function KPIGroup({ metrics, selected, onSelect, summary = false, ...theme }: KPIGroupProps) {
  const c = palette(theme)
  const reveal = useReveal(selected)
  const current = metrics[selected]
  if (summary) {
    return <View style={{ width:'100%', flexDirection:'row', gap:8 }}>
      {metrics.map((metric, i) => <Summary key={i} metric={metric} active={i===selected} select={()=>onSelect(i)} c={c}/>)}
    </View>
  }
  return (
    <View style={[card(c), { padding: 12 }]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {metrics.map((metric, i) => (
          <Pressable key={i} role="button" onPress={() => onSelect(i)} aria-pressed={i === selected}
            style={({ pressed }) => ({
              minWidth: 60, flex: 1, gap: 5, alignItems: 'center', paddingVertical: 10, opacity: pressed ? 0.8 : 1,
              backgroundColor: i === selected ? c.ink : c.soft, borderRadius: c.radius * 0.75,
            })}>
            <Text style={{ color: i === selected ? c.surface : c.muted, fontSize: 12 }}>{metric.label}</Text>
            <Text style={{ color: i === selected ? c.surface : c.ink, fontSize: 17, fontVariant: ['tabular-nums'], fontWeight: '700', letterSpacing: -0.5 }}>{showValue(metric)}</Text>
          </Pressable>
        ))}
      </View>
      {current && <Animated.View style={[reveal, { gap: 7 }]}>
        <History metric={current} c={c} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: c.muted, fontSize: 13 }}>Start · {showValue({ ...current, values: current.values.slice(0, 1) })}</Text>
          <Text style={{ color: c.muted, fontSize: 13 }}>Now · {showValue(current)}</Text>
        </View>
      </Animated.View>}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [index, setIndex] = useState(0)
  const metrics = [
    { label: 'Visits', values: [570, 792, 682, 617, 824, 799, 965, 801, 904, 1082, 983, 1206] },
    { label: 'Orders', values: [52, 48, 36, 51, 42, 26, 34, 39, 68, 51, 42, 63] },
    { label: 'Returns', values: [5, 6, 8, 9, 6, 3, 5, 6, 3, 2, 4, 2], unit: '%' },
  ]
  return <KPIGroup {...theme} metrics={metrics} selected={index} onSelect={setIndex} />
}
