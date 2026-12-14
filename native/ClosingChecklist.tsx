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

// Category: Finance
// https://riffui.com/components/closing-checklist/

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

export type ClosingChecklistProps = Theme & {
  title: string
  items: readonly [string, string, string]
  value: number
  onChange: (value: number) => void
}

// Review the completion of a financial close checklist.
export function ClosingChecklist({
  title, items, value: input, onChange, accent = '#ff5425', dark = false, radius = 14
}: ClosingChecklistProps) {
  const value = Number.isFinite(input) ? Math.min(7, Math.max(0, Math.round(input))) : 1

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

  const badge = (text:string, lit=false) =>
    <View style={{paddingHorizontal:9, paddingVertical:5, alignSelf:'center', flexShrink:1,
      borderRadius:Math.min(14,radius), backgroundColor:lit?accent:mist}}>
      {label(text, 12, lit?contrast(accent):ink, true)}
    </View>

  const pick = (names:readonly string[], notes:readonly string[], selected=value, multiple=false) =>
    <View role={multiple?undefined:"radiogroup"} accessibilityLabel={multiple?undefined:title}>
      {names.map((name,i)=>{
        const checked = multiple ? !!(selected & 1<<i) : selected===i
        return <Pressable key={i} role={multiple?'checkbox':'radio'} aria-checked={checked} {...spaceKey}
          accessibilityLabel={name+' '+(notes[i]??'')} onPress={()=>onChange(multiple ? selected^(1<<i) : i)}
          style={({pressed})=>({minHeight:44, flexDirection:'row', gap:8, alignItems:'center',
            borderTopWidth:i?1:0, borderColor:hair, opacity:pressed ? .72 : 1, outlineColor:ink})}>
          <Animated.View style={{transform:[{scale:checked?enter.opacity:1}],height:20,width:20,borderRadius:10,alignItems:'center',justifyContent:'center',
            backgroundColor:checked?accent:paper,borderWidth:checked?0:1.5,borderColor:sub}}>
            {checked ? multiple ? label('✓',14,contrast(accent),true) :
              <View style={{width:8,height:8,borderRadius:4,backgroundColor:contrast(accent)}}/> : null}
          </Animated.View>
          {flex(<Text numberOfLines={1} style={{fontSize:14,fontWeight:'500',color:checked?sub:ink,textDecorationLine:checked?'line-through':'none'}}>{name}</Text>)}
          {caption(notes[i])}
        </Pressable>
      })}
    </View>

  const ticks = (amount:number, total:number, tall=16) =>
    <View aria-hidden style={{gap:3, flexDirection:'row', alignItems:'center'}}>
      {Array.from({length:total},(_,i)=>
        <View key={i} style={{flex:1, height:tall+(i%5===0?5:0), borderRadius:2, backgroundColor:i<amount?paint:hair}}/>)}
    </View>

  const ribbon = (text:string, tag:string) => row(label(text,16,ink,true),badge(tag))

  const done=items.filter((s,i)=>value&(1<<i)).length
  return <Animated.View style={[{width:'100%', maxWidth:300, alignSelf:'center', gap:12,
    padding:14, borderRadius:radius+5, borderWidth:1, borderColor:hair, backgroundColor:paper}]}>
    {ribbon(title,done===3?'Closed':'In progress')}
    {ticks(done,3,8)}
    {pick(items,items.map((s,i)=>'0'+(i+1)),value,true)}
  </Animated.View>
}

export function Example(theme:Theme={}) {
  const [value, setValue] = useState(1)
  return <ClosingChecklist {...theme}
    title="Month end"
    items={["Reconcile","Accrue","Report"]}
    value={value}
    onChange={setValue} />
}
