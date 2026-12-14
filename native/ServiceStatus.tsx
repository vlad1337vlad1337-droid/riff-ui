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

// Category: Operations
// https://riffui.com/components/service-status/

import * as React from 'react'
import { useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'

const spaceKey = Platform.OS === 'web' ? {
  onKeyDown(e: { key: string; repeat?: boolean; currentTarget: { click(): void; tagName: string }; preventDefault(): void }) {
    if (e.key !== ' ' || e.currentTarget.tagName === 'BUTTON') return
    e.preventDefault()
    if (!e.repeat) e.currentTarget.click()
  },
} : {}

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.218 : 0.27
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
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
      // Defer OS preference changes so a page with many mounted previews can update safely.
      let timer: ReturnType<typeof setTimeout> | undefined
      const changed = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = setTimeout(update, 0)
      }
      media.addEventListener?.('change', changed)
      return () => { if (timer !== undefined) clearTimeout(timer); media.removeEventListener?.('change', changed) }
    }
    let live = true
    const update = (reduced: boolean) => { if (live) setAllowed(!reduced) }
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    return () => { live = false; sub.remove() }
  }, [])
  return allowed
}


// Only animate the detail that changed. Keep hit targets fixed.
function useChange(value: number) {
  const allowed = useMotionAllowed()
  const previous = React.useRef(value)
  const [ease] = useState(() => new Animated.Value(1))
  React.useEffect(() => {
    const changed = previous.current !== value
    previous.current = value
    if (!changed || !allowed) { ease.setValue(1); return }
    ease.setValue(0)
    const tween = Animated.timing(ease, {
      toValue: 1, duration: 230, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web'
    })
    tween.start()
    return () => tween.stop()
  }, [value, allowed, ease])
  return {
    opacity: ease.interpolate({inputRange: [0, 1], outputRange: [.64, 1]}),
    transform: [{translateY: ease.interpolate({inputRange: [0, 1], outputRange: [3, 0]})}]
  }
}

function contrast(hex: string) {
  const linear = [1,3,5].map(i => {
    const x = parseInt(hex.slice(i,i+2),16) / 255
    return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4
  })
  return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722 > .179 ? '#000000' : '#ffffff'
}

export type ServiceStatusProps = Theme & {
  title: string
  items: readonly [string, string, string]
  series: readonly [number, number, number]
  value: number
  onChange: (value: number) => void
}

// Check the current state and response time of each service.
export function ServiceStatus({
  title, items, series, value: input, onChange, accent = '#ff5425', dark = false, radius = 14
}: ServiceStatusProps) {
  const value = Number.isFinite(input) ? Math.min(2, Math.max(0, Math.round(input))) : 0

  const ink = dark ? '#f6f6f7' : '#171719'
  const sub = dark ? '#c1c1c5' : '#55555e'
  const paper = dark ? '#232326' : '#ffffff'
  const mist = dark ? '#343438' : '#f2f2f4'
  const hair = dark ? '#47474b' : '#e5e5e9'
  const paint = markColor(accent, dark)
  const curve = Math.max(0, radius - 4)
  const enter = useChange(value)

  const label = (content: React.ReactNode, size=14, color=ink, bold=false) =>
    <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={.82}
      style={{fontSize:size, fontWeight:bold?'600':'500', color, flexShrink:1,
        fontVariant:['tabular-nums'], letterSpacing: size>=20 ? -.7 : -.12}}>
      {content}
    </Text>

  const caption = (content: React.ReactNode) => label(content, 12, sub)

  const row = (...cells: React.ReactNode[]) =>
    <View style={{flexDirection:'row', alignItems:'center', justifyContent:'space-between', gap:8}}>
      {cells.map((cell,i)=><React.Fragment key={i}>{cell}</React.Fragment>)}
    </View>

  const flex = (...cells: React.ReactNode[]) =>
    <View style={{flex:1, minWidth:0, gap:4}}>
      {cells.map((cell,i)=><React.Fragment key={i}>{cell}</React.Fragment>)}
    </View>

  const detail = (content: React.ReactNode) =>
    <Animated.View accessibilityLiveRegion="polite" style={enter}>
      {label(content, 13, sub)}
    </Animated.View>

  const symbol = () =>
    <View aria-hidden pointerEvents="none" style={{width:24,height:24,justifyContent:'center',alignItems:'center'}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:2}}>
      {[6,14,21,11,7].map((h,i)=><View key={i} style={{width:2.5,height:h,backgroundColor:paint,borderRadius:2}}/>)}
    </View>
    </View>

  const pick = (names:readonly string[], notes:readonly string[], selected=value, multiple=false) =>
    <View role={multiple?undefined:"radiogroup"} accessibilityLabel={multiple?undefined:title}>
      {names.map((name,i)=>{
        const checked = multiple ? !!(selected & 1<<i) : selected===i
        return <Pressable key={i} role={multiple?'checkbox':'radio'} aria-checked={checked} {...spaceKey}
          accessibilityLabel={name+' '+(notes[i]??'')} onPress={()=>onChange(multiple ? selected^(1<<i) : i)}
          style={({pressed})=>({minHeight:44, flexDirection:'row', gap:8, alignItems:'center',
            borderTopWidth:i?1:0, borderColor:hair, opacity:pressed ? .72 : 1, outlineColor:ink})}>
          <Animated.View style={{transform:[{scale:checked?enter.opacity:1}],height:20,width:20,borderRadius:multiple?7:10,alignItems:'center',justifyContent:'center',
            backgroundColor:checked?accent:paper,borderWidth:checked?0:1.5,borderColor:sub}}>
            {checked ? multiple ? label('✓',14,contrast(accent),true) :
              <View style={{width:8,height:8,borderRadius:4,backgroundColor:contrast(accent)}}/> : null}
          </Animated.View>
          {flex(label(name,14,ink,checked))}
          {caption(notes[i])}
        </Pressable>
      })}
    </View>

  return <View style={{width:'100%', maxWidth:300, alignSelf:'center', gap:12,
    paddingHorizontal:6, paddingVertical:6, borderRadius:radius}}>
    {row(symbol(),flex(label(title,17,ink,true)))}
    <View>
      {items.map((name,i)=><Pressable key={i} role="button" accessibilityState={{selected:value===i}} aria-pressed={value===i}
        onPress={()=>onChange(i)} style={({pressed})=>({height:44,flexDirection:'row',alignItems:'center',gap:9,paddingHorizontal:8,
          backgroundColor:pressed?hair:value===i?mist:'transparent',borderRadius:curve,outlineColor:ink})}>
        {label(name,14,ink,i===value)}
        {flex(<Animated.View style={{height:6,borderRadius:3,backgroundColor:i===value?paint:sub,
          width:(100*series[i]/Math.max(1,...series)+'%') as `${number}%`,opacity:i===value?enter.opacity:1}}/>)}
        {label(series[i]+' ms',12,ink,i===value)}
      </Pressable>)}
    </View>
    {detail(items[value]+' · '+(series[value]>250?'Slow':'Healthy'))}
  </View>
}

export function Example(theme:Theme={}) {
  const [value, setValue] = useState(0)
  return <ServiceStatus {...theme}
    title="Status board"
    items={["API","Web","Sync"]}
    series={[82,135,380]}
    value={value}
    onChange={setValue} />
}
