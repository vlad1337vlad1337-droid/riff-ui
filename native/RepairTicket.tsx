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
// https://riffui.com/components/repair-ticket/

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

export type RepairTicketProps = Theme & {
  title: string
  items: readonly [string, string, string]
  value: number
  onChange: (value: number) => void
}

// Trace maintenance from report to return to service.
export function RepairTicket({
  title, items, value: input, onChange, accent = '#ff5425', dark = false, radius = 14
}: RepairTicketProps) {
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

  const mark = (color:string) =>
    <View aria-hidden style={{height:38,width:38,borderRadius:38*.3,
      backgroundColor:color,alignItems:'center',justifyContent:'center'}}>
      <Emblem color={contrast(color)} index={value}/>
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

  const path = (active:number, names:readonly string[]) =>
    <View style={{flexDirection:'row'}}>
      {names.map((name,i)=>
        <Pressable key={i} role="button" accessibilityState={{selected:active===i}} aria-pressed={active===i} onPress={()=>onChange(i)}
          style={({pressed})=>({opacity:pressed ? .72 : 1,flex:1,minHeight:50,alignItems:'center',gap:6,outlineColor:ink})}>
          <View style={{width:'100%',height:24,justifyContent:'center',alignItems:'center'}}>
            <View style={{position:'absolute',left:i===0?'50%':0,right:i===names.length-1?'50%':0,
              height:3,backgroundColor:i<active?paint:hair}}/>
            <Animated.View style={{transform:[{scale:i===active?enter.opacity:1}],height:24,width:24,alignItems:'center',justifyContent:'center',borderRadius:12,
              backgroundColor:i<=active?accent:mist}}>
              {label(i<active?'✓':i+1,12,i<=active?contrast(accent):sub,true)}
            </Animated.View>
          </View>
          {label(name,12,i===active?ink:sub,active===i)}
        </Pressable>
      )}
    </View>

  const next = (size:number) => (value+1)%size

  return <View style={{width:'100%', maxWidth:300, alignSelf:'center', gap:12,
    padding:14, borderRadius:radius+5, borderWidth:1, borderColor:hair, backgroundColor:paper}}>
    {row(mark(accent),flex(caption(title),detail(['Inspection due','Assigned to Jo','Back online'][value])))}
    {path(value,items)}
    {action(['Assign','Finish','Reset'][value],next(3))}
  </View>
}

export function Example(theme:Theme={}) {
  const [value, setValue] = useState(0)
  return <RepairTicket {...theme}
    title="Machine 03"
    items={["Report","Repair","Ready"]}
    value={value}
    onChange={setValue} />
}

function Emblem({color,index=0}:{color:string;index?:number}){
  return <View aria-hidden pointerEvents="none" style={{width:24,height:24,alignItems:'center',justifyContent:'center'}}>
    {index===0&&<>
      <View style={{width:4,height:3,borderRadius:4,backgroundColor:color,position:'absolute'}}/>
          <View style={{width:16,height:16,borderWidth:1.7,borderColor:color,borderRadius:6,transform:[{rotate:'45deg'}]}}/>
          {[0,1,2,3].map(i=><View key={i} style={{position:'absolute',height:6,width:6,borderRadius:4,backgroundColor:color,transform:[{rotate:(i*90)+'deg'},{translateY:9}]}}/>)}
    </>}
    {index===1&&<>
      <View style={{gap:4}}>{[4,12,7].map((x,i)=><View key={i} style={{width:20,height:1.8,borderRadius:2,
            backgroundColor:color}}><View style={{width:5,height:5,borderRadius:3,backgroundColor:color,marginTop:-1.6,marginLeft:x}}/></View>)}</View>
    </>}
    {index===2&&<>
      <View style={{width:22,height:22,borderRadius:12,borderColor:color,borderWidth:1.6,alignItems:'center',justifyContent:'center'}}><View style={{width:10,height:6,borderLeftWidth:1.8,borderBottomWidth:1.8,borderColor:color,transform:[{rotate:'-45deg'}],marginTop:-2}}/></View>
    </>}
  </View>
}
