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

// Category: Voice
// https://riffui.com/components/waveform/

import * as React from 'react'
import { Platform, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.19 : 0.294
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  const ink = dark ? '#fafafa' : '#171717'
  const muted = dark ? '#bcbcc2' : '#62626a'
  const soft = dark ? '#343437' : '#f3f3f5'
  const surface = dark ? '#202023' : '#ffffff'
  const card = {
    backgroundColor: surface, borderColor: dark ? '#39393e' : '#e5e5ea', borderWidth: 1,
    alignSelf: 'center', width: '100%', maxWidth: 308, padding: 16, gap: 12, borderRadius: radius,
  } as const
  return { ink, muted, soft, surface, accent: markColor(accent, dark), card, radius }
}
const row = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const

export type WaveformProps = Theme & {
  values: readonly number[]
  value: number
  title: string
  onChange: (value: number) => void
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0))
}

export function Waveform({ values, value, title, onChange, ...theme }: WaveformProps) {
  const c = palette(theme)
  const width = React.useRef(0)
  const seek = (x: number) => { if (width.current > 0) onChange(clamp(x / width.current)) }
  const position = clamp(value)
  const percent = Math.round(position * 100)
  const keys = Platform.OS === 'web' ? {
    onKeyDown: (event: {key:string;preventDefault:()=>void}) => {
      const steps: Record<string,number> = { ArrowRight: position + .04, ArrowUp: position + .04, ArrowLeft: position - .04, ArrowDown: position - .04, Home: 0, End: 1 }
      const next = steps[event.key]
      if (typeof next === 'number') { event.preventDefault(); onChange(clamp(next)) }
    },
  } : {}
  return <View style={c.card}>
    <View style={row}>
      <Text numberOfLines={1} style={{ flex: 1, fontSize: 16, color: c.ink, fontWeight: '600' }}>{title}</Text>
      <Text style={{ fontSize: 13, color: c.muted, fontVariant: ['tabular-nums'] }}>{percent}%</Text>
    </View>
    <View {...keys} accessible role="slider" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} accessibilityLabel={title} tabIndex={0}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      accessibilityActions={[{name: 'increment'}, {name: 'decrement'}]}
      onAccessibilityAction={e => onChange(clamp(position + (e.nativeEvent.actionName === 'increment' ? .04 : -.04)))}
      onLayout={e => { width.current = e.nativeEvent.layout.width }}
      onStartShouldSetResponder={() => true}
      onResponderGrant={e => seek(e.nativeEvent.locationX)} onResponderMove={e => seek(e.nativeEvent.locationX)}
      style={[row, { height: 82, gap: 2, borderRadius: c.radius, outlineColor: c.ink }, Platform.OS === 'web' && ({ touchAction: 'pan-y', cursor: 'ew-resize' } as object)]}>
      {Array.from({ length: 42 }, (_, i) => {
        const sample = values[Math.floor(i * values.length / 42)] ?? 0
        return <View pointerEvents="none" key={i} style={{ flex: 1, borderRadius: 4, height: Math.round(500 + clamp(sample) * 5500) / 100,
          backgroundColor: (i+.5) / 42 <= position ? c.accent : c.muted, opacity: (i+.5) / 42 <= position ? 1 : .76 }}/>
      })}
      <View pointerEvents="none" style={{position:'absolute',height:80,width:2,marginLeft:-1,borderRadius:1,backgroundColor:c.ink,left:`${position*100}%`}}/>
    </View>
  </View>
}

const samples = Array.from({ length: 42 }, (_, i) => Math.pow(Math.sin(i * .21 + .25), 2) * (.66 + Math.cos(i * 1.42) * .32))
export function Example(theme: Theme = {}) {
  const [value, seek] = React.useState(.45)
  return <Waveform {...theme} title="Take 03" value={value} values={samples} onChange={seek}/>
}
