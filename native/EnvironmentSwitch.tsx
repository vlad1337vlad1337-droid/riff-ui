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
// https://riffui.com/components/environment-switch/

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

export type EnvironmentSwitchProps = Theme & {
  title: string
  items: readonly [string, string, string]
  value: number
  onChange: (value: number) => void
}

// Compare versions across isolated environments.
export function EnvironmentSwitch({
  title, items, value: input, onChange, accent = '#ff5425', dark = false, radius = 14
}: EnvironmentSwitchProps) {
  const value = Number.isFinite(input) ? Math.min(2, Math.max(0, Math.round(input))) : 1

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

  const badge = (text:string, lit=false) =>
    <View style={{paddingHorizontal:9, paddingVertical:5, alignSelf:'center', flexShrink:1,
      borderRadius:Math.min(14,radius), backgroundColor:lit?accent:mist}}>
      {label(text, 12, lit?contrast(accent):ink, true)}
    </View>

  const mark = (index:number, color:string) =>
    <View aria-hidden style={{height:38,width:38,borderRadius:12,
      backgroundColor:color,alignItems:'center',justifyContent:'center'}}>
      <EnvironmentMark color={contrast(color)} index={index}/>
    </View>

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

  const ribbon = (text:string, tag:string) => row(label(text,16,ink,true),badge(tag))

  return <View style={{width:'100%', maxWidth:300, alignSelf:'center', gap:12,
    padding:14, borderRadius:radius+5, borderWidth:1, borderColor:hair, backgroundColor:paper}}>
    {ribbon(title,items[value])}
    {row(mark(value,accent),flex(metric('2.4.'+[8,7,5][value],22),caption(['Debug','Staging','Production'][value])))}
    {options(items)}
  </View>
}

export function Example(theme:Theme={}) {
  const [value, setValue] = useState(1)
  return <EnvironmentSwitch {...theme}
    title="Workspace"
    items={["Local","Test","Live"]}
    value={value}
    onChange={setValue} />
}

function EnvironmentMark({color,index=0}:{color:string;index?:number}){
  return <View aria-hidden pointerEvents="none" style={{width:24,height:24,alignItems:'center',justifyContent:'center'}}>
    {index===0&&<>
      <View style={{flexDirection:'row',gap:6}}>
              {[-1,1].map(side=><View key={side} style={{width:10,height:10,borderLeftWidth:2,borderTopWidth:2,borderColor:color,transform:[{rotate:(side===1?135:-45)+'deg'}]}}/>)}
            </View><View style={{position:'absolute',width:2,height:18,backgroundColor:color,borderRadius:2,transform:[{rotate:'18deg'}]}}/>
    </>}
    {index===1&&<>
      {Array.from({length:3},(_,i)=><View key={i} style={{position:'absolute',width:23,height:11,borderRadius:8,borderColor:color,borderWidth:1.5,transform:[{rotate:(i*60+30)+'deg'}]}}/>)}<View style={{width:4,height:4,backgroundColor:color,borderRadius:3}}/>
    </>}
    {index===2&&<>
      {Array.from({length:6},(_,i)=><View key={i} style={{position:'absolute',width:24,height:11,borderRadius:8,borderColor:color,borderWidth:1.25,transform:[{rotate:i*30+'deg'}]}}/>)}
    </>}
  </View>
}
