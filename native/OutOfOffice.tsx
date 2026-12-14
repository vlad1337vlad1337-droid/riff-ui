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

// Category: Workspace
// https://riffui.com/components/out-of-office/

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

export type OutOfOfficeProps = Theme & {
  title: string
  items: readonly [string, string, string]
  value: number
  onChange: (value: number) => void
}

// Preview and enable an out-of-office response.
export function OutOfOffice({
  title, items, value: input, onChange, accent = '#ff5425', dark = false, radius = 14
}: OutOfOfficeProps) {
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

  const detail = (content: React.ReactNode) =>
    <Animated.View accessibilityLiveRegion="polite" style={enter}>
      {label(content, 13, sub)}
    </Animated.View>

  const sheet = (...cells:React.ReactNode[]) =>
    <View style={{backgroundColor:mist, borderRadius:curve, padding:10, gap:6}}>
      {cells.map((cell,i)=><React.Fragment key={i}>{cell}</React.Fragment>)}
    </View>

  const mark = (color:string) =>
    <View aria-hidden style={{height:40,width:40,borderRadius:40*.3,
      backgroundColor:color,alignItems:'center',justifyContent:'center'}}>
      <Emblem color={contrast(color)} index={value}/>
    </View>

  const thumb = useSlide(value*18)
  const toggle = (off:string, on:string, active=!!value, next=active?0:1) =>
    <Pressable role="switch" aria-checked={active} {...spaceKey} accessibilityLabel={(active?on:off) || title}
      onPress={()=>onChange(next)} style={({pressed})=>({minHeight:44, flexDirection:'row', alignItems:'center',
        justifyContent:'space-between', gap:8, opacity:pressed ? .72 : 1, outlineColor:ink})}>
      {label(active?on:off,14,ink,true)}
      <View style={{width:46,height:28,padding:3,borderRadius:14,alignItems:'flex-start',
        backgroundColor:active?accent:sub}}>
        <Animated.View style={{width:22,height:22,borderRadius:11,transform:[{translateX:thumb}],backgroundColor:active?contrast(accent):paper}}/>
      </View>
    </Pressable>

  return <View style={{width:'100%', maxWidth:300, alignSelf:'center', gap:12,
    padding:14, borderRadius:radius+5, borderWidth:1, borderColor:hair, backgroundColor:paper}}>
    {row(mark(value?accent:mist),flex(label(title,16,ink,true),caption('July 1 – 6')))}
    {sheet(detail(items[0]))}
    {toggle(items[1],items[2])}
  </View>
}

export function Example(theme:Theme={}) {
  const [value, setValue] = useState(0)
  return <OutOfOffice {...theme}
    title="Away reply"
    items={["Back on July 7","Off","Active"]}
    value={value}
    onChange={setValue} />
}

function Emblem({color,index=0}:{color:string;index?:number}){
  return <View aria-hidden pointerEvents="none" style={{width:24,height:24,alignItems:'center',justifyContent:'center'}}>
    {index===0&&<>
      <View style={{width:22,height:16,borderWidth:1.75,borderRadius:4,borderColor:color,alignItems:'center',overflow:'hidden'}}>
              <View style={{width:15,height:15,borderWidth:1.75,borderRadius:3,borderColor:color,transform:[{rotate:'45deg'}],marginTop:-9}}/>
            </View>
    </>}
    {index===1&&<>
      <View style={{width:20,height:20,borderRadius:11,borderWidth:1.8,borderColor:color,borderRightColor:'transparent',transform:[{rotate:'-15deg'}]}}/><View style={{position:'absolute',width:8,height:8,borderRightWidth:2,borderBottomWidth:2,borderColor:color,top:2,right:3}}/>
    </>}
  </View>
}
