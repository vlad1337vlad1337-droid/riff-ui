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
// https://riffui.com/components/inventory-turnover/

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

export type InventoryTurnoverProps = Theme & {
  title: string
  items: readonly [string, string]
  series: readonly [number, number, number, number]
  value: number
  onChange: (value: number) => void
}

// Compare remaining and sold units by collection.
export function InventoryTurnover({
  title, items, series, value: input, onChange, accent = '#ff5425', dark = false, radius = 14
}: InventoryTurnoverProps) {
  const value = Number.isFinite(input) ? Math.min(1, Math.max(0, Math.round(input))) : 0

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

  const metric = (content: React.ReactNode, size=29) =>
    <Animated.View accessibilityLiveRegion="polite" style={[{minWidth:0, flexShrink:1}, enter]}>
      {label(content, size, ink, true)}
    </Animated.View>

  const detail = (content: React.ReactNode) =>
    <Animated.View accessibilityLiveRegion="polite" style={enter}>
      {label(content, 13, sub)}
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
    return <View style={{flexDirection:'row',backgroundColor:'transparent',borderRadius:radius}}
      onLayout={({nativeEvent})=>measure(nativeEvent.layout.width)}>
      {ready && <Animated.View pointerEvents="none" style={{
        position:'absolute', left:0, top:0, bottom:0, width:cell, padding:4,
        transform:[{translateX:Animated.multiply(position,cell)}]}}>
        <View style={{flex:1,backgroundColor:mist,borderRadius:curve,alignItems:"center",justifyContent:"flex-end"}}><View style={{height:3,width:16,borderRadius:2,marginBottom:2,backgroundColor:paint}}/></View>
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

  const meter = (fraction:number, height=8, tint=paint) =>
    <View accessibilityRole="progressbar" accessibilityLabel={title}
      accessibilityValue={{min:0,max:100,now:Math.round(100*Math.min(1,Math.max(0,fraction)))}}
      style={{height, borderRadius:height/2, overflow:'hidden', backgroundColor:hair}}>
      <Animated.View style={{width:(100*Math.min(1,Math.max(0,fraction))+'%') as `${number}%`,height,
        borderRadius:height/2, backgroundColor:tint, opacity:enter.opacity}}/>
    </View>

  const garment = (color=accent) =>
    <Animated.View aria-hidden style={[enter,{width:68,height:74,borderRadius:curve,
      backgroundColor:color,alignItems:'center',justifyContent:'center'}]}>
      <Weave phase={value*1.35} color={contrast(color)}/>
    </Animated.View>

  const pct = (x:number,y:number) => y>0 ? Math.round(x/y*100) : 0

  const ratio = (x:number,y:number) => y>0 ? x/y : 0

  return <View style={{width:'100%', maxWidth:300, alignSelf:'center', gap:12,
    padding:14, borderRadius:radius+5, borderWidth:1, borderColor:hair, backgroundColor:paper}}>
    {row(garment(value?ink:accent),flex(caption(title),metric(pct(series[value],series[value+2])+'%',23),detail(series[value]+' sold')))}
    {meter(ratio(series[value],series[value+2]))}
    {options(items)}
  </View>
}

export function Example(theme:Theme={}) {
  const [value, setValue] = useState(0)
  return <InventoryTurnover {...theme}
    title="Sell-through"
    items={["Spring","Autumn"]}
    series={[190,115,240,310]}
    value={value}
    onChange={setValue} />
}

// The same cubic curves as Orbit Tee, with fewer lines at thumbnail size.
type Stitch = [number,number,number,number,number,number,number,number]
function Weave({color,phase}:{color:string;phase:number}){
  const paths:Stitch[]=[]
  const draw=(...p:Stitch)=>paths.push(p)
  const mirror=(...p:Stitch)=>{
    draw(...p)
    draw(200-p[0],p[1],200-p[2],p[3],200-p[4],p[5],200-p[6],p[7])
  }
  const lines=(count:number,fn:(t:number)=>void)=>{
    for(let i=0;i<count;i++)fn(i/(count-1))
  }
  const wave=(t:number)=>Math.sin(Math.PI*t)*Math.sin(4.5*t+phase)
  // Collar, dropped shoulders, curved hem.
  lines(12,t=>{
    const w=48+5*t, y=37+137*t
    draw(100-w,y,78,y+37*wave(t)+24*(1-t),121,y-45*wave(t)+24*(1-t),100+w,y)
  })
  lines(2,t=>draw(78-7*t,25+3*t,80-5*t,40+11*t,120+5*t,40+11*t,122+7*t,25+3*t))
  lines(5,t=>mirror(49+18*t,36-7*t,34+32*t,44+10*t,20+24*t,61+8*t,10+30*t,82+16*t))
  const size=60
  // A single SVG path keeps the web preview sharp at any scale.
  if(Platform.OS==='web'){
    const d=paths.map(([x,y,...rest])=>'M'+x+' '+y+'C'+rest.map(n=>+n.toFixed(2)).join(' ')).join('')
    return React.createElement('svg',{'aria-hidden':true,width:size,height:size,viewBox:'0 0 200 200',style:{pointerEvents:'none'}},
      React.createElement('path',{d,fill:'none',stroke:color,strokeWidth:4.8,strokeLinecap:'round'}))
  }
  // Flatten the same curves to short strokes for core React Native Views.
  const strokes:React.ReactNode[]=[]
  const scale=size/200,weight=Math.max(.65,scale*4.8)
  for(const [x0,y0,x1,y1,x2,y2,x3,y3] of paths){
    let x=x0,y=y0
    const steps=Math.max(2,Math.min(14,Math.ceil(scale*(Math.hypot(x1-x0,y1-y0)+Math.hypot(x2-x1,y2-y1)+Math.hypot(x3-x2,y3-y2))/8)))
    for(let i=1;i<=steps;i++){
      const t=i/steps,u=1-t
      const point=(a:number,b:number,c:number,d:number)=>a*u*u*u+3*b*t*u*u+3*c*t*t*u+d*t*t*t
      const nx=point(x0,x1,x2,x3),ny=point(y0,y1,y2,y3)
      const length=Math.hypot(ny-y,nx-x)*scale+weight
      strokes.push(<View key={strokes.length} style={{position:'absolute',backgroundColor:color,height:weight,width:length,borderRadius:weight/2,
        top:(y+ny)*scale/2-weight/2,left:(x+nx)*scale/2-length/2,transform:[{rotate:Math.atan2(ny-y,nx-x)+'rad'}]}}/>)
      x=nx;y=ny
    }
  }
  return <View aria-hidden pointerEvents="none" style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
    <View style={{width:size,height:size}}>{strokes}</View>
  </View>
}
