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
// https://riffui.com/components/admin-audit-trail/

import * as React from 'react'
import { useState } from 'react'
import { Image, AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'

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
  const direction = value < previous.current ? -1 : 1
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
    transform: [{translateY: ease.interpolate({inputRange: [0, 1], outputRange: [direction * 6, 0]})}]
  }
}

function contrast(hex: string) {
  const linear = [1,3,5].map(i => {
    const x = parseInt(hex.slice(i,i+2),16) / 255
    return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4
  })
  return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722 > .179 ? '#000000' : '#ffffff'
}

export type AdminAuditTrailProps = Theme & {
  photos?: readonly string[]
  title: string
  items: readonly [string, string, string]
  value: number
  onChange: (value: number) => void
}

// Review actor and time for individual admin events.
export function AdminAuditTrail({
  photos = [], title, items, value: input, onChange, accent = '#ff5425', dark = false, radius = 14
}: AdminAuditTrailProps) {
  const value = Number.isFinite(input) ? Math.min(2, Math.max(0, Math.round(input))) : 2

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

  const sheet = (...cells:React.ReactNode[]) =>
    <View style={{backgroundColor:mist, borderRadius:curve, padding:10, gap:6}}>
      {cells.map((cell,i)=><React.Fragment key={i}>{cell}</React.Fragment>)}
    </View>

  const badge = (text:string, lit=false) =>
    <View style={{paddingHorizontal:9, paddingVertical:5, alignSelf:'center', flexShrink:1,
      borderRadius:Math.min(14,radius), backgroundColor:lit?accent:mist}}>
      {label(text, 12, lit?contrast(accent):ink, true)}
    </View>

  const logo = () =>
    <View aria-hidden style={{height:21, width:25, paddingHorizontal:2, flexDirection:'row', alignItems:'center', gap:2, transform:[{skewX:'-11deg'}]}}>
      {[12,19,12].map((h,i) => <View key={i} style={{width:5,height:h,marginTop:i===0?6:0,borderRadius:3,backgroundColor:paint}}/>)}
    </View>

  const button = (text:string, next:number, primary=true, selected?:boolean, disabled=false, hint=text) =>
    <Pressable role="button" disabled={disabled} accessibilityLabel={hint || title}
      accessibilityState={{disabled, selected}} aria-pressed={selected} onPress={() => onChange(next)}
      style={({pressed})=>({minHeight:44, flexGrow:1, flexBasis:0, minWidth:0, alignItems:'center',
        justifyContent:'center', borderRadius:curve, paddingHorizontal:4, backgroundColor:primary?accent:mist,
        opacity:disabled ? .5 : pressed ? .77 : 1, outlineColor:ink})}>
      {label(text,text.length>4&&selected!==undefined?12:14, primary?contrast(accent):ink, true)}
    </Pressable>

  const dots = (i:number,total:number) =>
    <View aria-hidden style={{flexDirection:'row', gap:5, alignItems:'center', justifyContent:'center'}}>
      {Array.from({length:total},(_,j)=>
        <View key={j} style={{height:7, width:j===i?18:7, borderRadius:4, backgroundColor:j===i?paint:hair}}/>)}
    </View>

  const pager = (total:number) => {
    const arrow = (direction:number) => <Pressable role="button"
      accessibilityLabel={direction===1?'Next':'Previous'}
      onPress={()=>onChange((value+total+direction)%total)}
      style={({pressed})=>({height:44,width:44,borderRadius:22,backgroundColor:pressed?hair:mist,
        justifyContent:'center',alignItems:'center',outlineColor:ink})}>
      <View style={{width:10,height:10,borderRightWidth:2,borderTopWidth:2,borderColor:ink,
        transform:[{translateX:-direction*2},{rotate:direction===1?'45deg':'-135deg'}]}}/>
    </Pressable>
    return row(arrow(-1), dots(value,total), arrow(1))
  }

  return <View style={{width:'100%', maxWidth:300, alignSelf:'center', gap:12,
    padding:14, borderRadius:radius+5, borderWidth:1, borderColor:hair, backgroundColor:paper}}>
    {row(logo(),flex(label(title,17,ink,true)),badge('#'+(456+value)))}
    {sheet(metric(items[value],19),row(<Portrait uri={photos[value]} size={28}/>,flex(caption(["Anna Cole","Alex Lee","Noah Bell"][value])),caption(['10:16','10:24','10:35'][value])))}
    {pager(3)}
  </View>
}

export function Example(theme:Theme={}) {
  const [value, setValue] = useState(2)
  return <AdminAuditTrail {...theme} photos={previewPhotos}
    title="Audit trail"
    items={["Edited plan","Added user","Updated role"]}
    value={value}
    onChange={setValue} />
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
