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

// Category: Analytics
// https://riffui.com/components/sparkline-metric/

import * as React from 'react'
import { useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'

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

// A single interruptible spring tracks both taps and external value changes.
function useSlide(target:number) {
  const allowed = useMotionAllowed()
  const [offset] = useState(() => new Animated.Value(target))
  React.useEffect(() => {
    if (!allowed) { offset.setValue(target); return }
    const spring = Animated.spring(offset, {toValue:target, stiffness:320,
      damping:25, mass:.73, useNativeDriver:Platform.OS!=='web'})
    spring.start()
    return () => spring.stop()
  },[offset, target, allowed])
  return offset
}

export type SparklineMetricProps = Theme & {
  title: string
  items: readonly [string, string]
  series: readonly [number, number, number, number, number, number, number, number, number, number, number, number, number, number]
  value: number
  onChange: (value: number) => void
}

// Switch a compact sparkline between two weeks.
export function SparklineMetric({
  title, items, series, value: input, onChange, accent = '#ff5425', dark = false, radius = 14
}: SparklineMetricProps) {
  const value = Number.isFinite(input) ? Math.min(1, Math.max(0, Math.round(input))) : 1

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

  const column = (...cells: React.ReactNode[]) =>
    <View style={{gap:4, flexShrink:1, minWidth:0}}>
      {cells.map((cell,i)=><React.Fragment key={i}>{cell}</React.Fragment>)}
    </View>

  const flex = (...cells: React.ReactNode[]) =>
    <View style={{flex:1, minWidth:0, gap:4}}>
      {cells.map((cell,i)=><React.Fragment key={i}>{cell}</React.Fragment>)}
    </View>

  const metric = (content: React.ReactNode, size=29) =>
    <Animated.View accessibilityLiveRegion="polite" style={[{minWidth:0, flexShrink:1}, enter]}>
      {label(content, size, ink, true)}
    </Animated.View>

  const button = (text:string, next:number, primary=true, selected?:boolean, disabled=false, hint=text) =>
    <Pressable role="button" disabled={disabled} accessibilityLabel={hint || title}
      accessibilityState={{disabled, selected}} aria-pressed={selected} onPress={() => onChange(next)}
      style={({pressed})=>({minHeight:44, flexGrow:1, flexBasis:0, minWidth:0, alignItems:'center',
        justifyContent:'center', borderRadius:curve, paddingHorizontal:4, backgroundColor:primary?accent:mist,
        opacity:disabled ? .5 : pressed ? .77 : 1, outlineColor:ink})}>
      {label(text,text.length>4&&selected!==undefined?12:14, primary?contrast(accent):ink, true)}
    </Pressable>

  const position = useSlide(value)
  const [trackWidth,measure] = useState(0)
  const options = (names:readonly string[], selected=value, start=0) => {
    const cell = trackWidth/names.length
    const ready = selected>=start && selected<start+names.length && cell>0
    return <View style={{flexDirection:'row',backgroundColor:mist,borderRadius:radius+6}}
      onLayout={({nativeEvent})=>measure(nativeEvent.layout.width)}>
      {ready && <Animated.View pointerEvents="none" style={{
        position:'absolute', left:0, top:0, bottom:0, width:cell, padding:4,
        transform:[{translateX:Animated.multiply(position,cell)}]}}>
        <View style={{flex:1,borderRadius:radius+6,backgroundColor:paper,borderColor:hair,borderWidth:1,alignItems:"center",justifyContent:"flex-end"}}><View style={{height:2,width:14,borderRadius:2,marginBottom:1,backgroundColor:paint}}/></View>
      </Animated.View>}
      {names.map((name,i)=>{
        const active=selected===i+start
        return <Pressable key={i} role="button" aria-pressed={active}
          accessibilityState={{selected:active}} accessibilityLabel={name || title}
          onPress={()=>onChange(i+start)}
          style={({pressed})=>({flex:1,minHeight:44,justifyContent:'center',alignItems:'center',
            borderRadius:curve, outlineColor:ink,opacity:pressed ? .7 : 1})}>
          {label(name,name.length>4?12:14,active?ink:sub,active)}
        </Pressable>
      })}
    </View>
  }

  const sum = (ns:readonly number[]) => ns.reduce((a,b)=>a+b,0)

  const graph = (values:readonly number[], kind:'line'|'steps'|'dots'|'area', cursor=-1, height=72) => {
    const peak=Math.max(1,...values)
    const dx=(width-12)/Math.max(1,values.length-1)
    const y=(n:number)=>(1-n/peak)*(height-12)+6
    return <View role="img" accessibilityLabel={title+' · '+values.join(', ')}
      onLayout={e=>setWidth(Math.max(12,e.nativeEvent.layout.width))} style={{height,overflow:'hidden'}}>
      {[.25,.5,.75,1].map(f=><View key={f} style={{position:'absolute',top:height*f-1,left:0,right:0,height:1,backgroundColor:hair}}/>)}
      {values.map((n,i)=>{
        const x=6+dx*i, top=y(n), dy=y(values[i+1]??n)-top
        const length=Math.hypot(dx,dy), midX=x+dx/2, midY=top+dy/2
        return <React.Fragment key={i}>
          {i<values.length-1 && kind==='steps' && <>
            <View style={{position:'absolute',left:x,top,width:dx+2,height:2,backgroundColor:paint}}/>
            <View style={{position:'absolute',left:x+dx,top:Math.min(top,top+dy),height:Math.abs(dy),width:2,backgroundColor:paint}}/>
          </>}
          {kind==='area' && <View style={{position:'absolute',left:x-dx/2,top,width:dx,bottom:0,backgroundColor:paint,opacity:.18}}/>}
          {i<values.length-1 && (kind==='line' || kind==='area') &&
            <View style={{position:'absolute',left:midX-length/2,top:midY-1.5,width:length+1,height:3,
              borderRadius:2,backgroundColor:paint,transform:[{rotate:(Math.atan2(dy,dx)+'rad') as `${number}rad`}]}}/>}
          {i===cursor && <View style={{position:'absolute',left:x-.5,top:0,bottom:0,width:1,backgroundColor:ink}}/>}
          <View style={{position:'absolute',left:x-5,top:top-5,width:10,height:10,borderRadius:5,
            borderWidth:2,borderColor:i===cursor?ink:paper,backgroundColor:i===cursor || kind==='dots'?paint:sub}}/>
        </React.Fragment>
      })}
    </View>
  }

  const [width,setWidth]=useState(90)
  const values=series.slice(value*7,(value+1)*7)
  return <View style={{width:'100%', maxWidth:300, alignSelf:'center', gap:12,
    padding:14, borderRadius:radius+5, borderWidth:1, borderColor:hair, backgroundColor:paper}}>
    {row(column(caption(title),metric(sum(values),27)),flex(graph(values,'line',-1,45)))}
    {options(items)}
  </View>
}

export function Example(theme:Theme={}) {
  const [value, setValue] = useState(1)
  return <SparklineMetric {...theme}
    title="Orders"
    items={["Last week","This week"]}
    series={[21,35,24,38,22,40,52,32,14,42,38,62,54,78]}
    value={value}
    onChange={setValue} />
}
