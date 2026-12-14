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
// https://riffui.com/components/virtual-card/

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

export type VirtualCardProps = Theme & {
  title: string
  items: readonly [string, string, string]
  value: number
  onChange: (value: number) => void
}

// Rotate through masked sample card endings.
export function VirtualCard({
  title, items, value: input, onChange, accent = '#ff5425', dark = false, radius = 14
}: VirtualCardProps) {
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

  const row = (...cells: React.ReactNode[]) =>
    <View style={{flexDirection:'row', alignItems:'center', justifyContent:'space-between', gap:8}}>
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

  const button = (text:string, next:number, primary=true, selected?:boolean, disabled=false, hint=text) =>
    <Pressable role="button" disabled={disabled} accessibilityLabel={hint || title}
      accessibilityState={{disabled, selected}} aria-pressed={selected} onPress={() => onChange(next)}
      style={({pressed})=>({minHeight:44, flexGrow:1, flexBasis:0, minWidth:0, alignItems:'center',
        justifyContent:'center', borderRadius:curve, paddingHorizontal:4, backgroundColor:primary?accent:mist,
        opacity:disabled ? .5 : pressed ? .77 : 1, outlineColor:ink})}>
      {label(text,text.length>4&&selected!==undefined?12:14, primary?contrast(accent):ink, true)}
    </Pressable>

  const action = (text:string, next:number, primary=true) => row(button(text,next,primary))

  const ribbon = (text:string, tag:string) => row(label(text,16,ink,true),badge(tag))

  const stripes = (height=28) =>
    <View aria-hidden style={{height,flexDirection:'row',overflow:'hidden',gap:4}}>
      {Array.from({length:32},(_,i)=><View key={i} style={{flex:1,marginVertical:-10,
        transform:[{skewX:'-25deg'}],backgroundColor:i%3===0?paint:hair}}/>)}
    </View>

  const next = (size:number) => (value+1)%size

  const progress = useSlide(value)
  const tone = ['#242334','#154f54','#534266'][value]
  return <View style={{width:'100%', maxWidth:300, alignSelf:'center', gap:12,
    padding:6, borderRadius:radius}}>
    <View style={{borderRadius:radius+4,backgroundColor:tone,padding:16,overflow:'hidden',height:143,justifyContent:'space-between'}}>
      <View pointerEvents="none" aria-hidden style={{position:'absolute',right:-15,top:15,width:118,height:118}}>
        <Animated.View style={{width:118,height:118,alignItems:'center',justifyContent:'center',
          transform:[{rotate:progress.interpolate({inputRange:[0,1],outputRange:['-17deg','36deg'],extrapolate:'clamp'})}]}}>
          {Array.from({length:15},(_,j)=><View key={j} style={{position:'absolute',borderWidth:1.55,
            borderColor:['#bcb0ff','#9be9c7','#ffb29c'][value],height:67+j*1.9,width:33+j*2,borderRadius:45,transform:[{rotate:(j*7+21)+'deg'}]}}/>)}
        </Animated.View>
      </View>
      {row(label(title,15,'#ffffff',true),<View style={{padding:5,borderRadius:10,backgroundColor:'#090919de'}}>{label('Demo',12,'#ffffff')}</View>)}
      <View aria-hidden style={{width:27,height:20,borderRadius:5,backgroundColor:'#e9cf9e',alignItems:'center',justifyContent:'center'}}>
        <View style={{width:10,height:20,borderLeftWidth:1,borderRightWidth:1,borderColor:'#9b7840'}}/>
      </View>
      <Animated.View style={enter} accessibilityLiveRegion="polite">
        {label('••••  '+items[value],23,'#ffffff',true)}
      </Animated.View>
    </View>
    {action('New ending',next(3))}
  </View>
}

export function Example(theme:Theme={}) {
  const [value, setValue] = useState(0)
  return <VirtualCard {...theme}
    title="One-time card"
    items={["4722","3920","8193"]}
    value={value}
    onChange={setValue} />
}
