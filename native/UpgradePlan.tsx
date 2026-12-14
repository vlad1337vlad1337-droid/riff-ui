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

// Category: Identity
// https://riffui.com/components/upgrade-plan/

import { useRef, useState, useEffect, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Platform, View, Pressable, Text, type ViewStyle } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function foreground(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
  })
  return .2126 * r + .7152 * g + .0722 * b > .179 ? '#000000' : '#ffffff'
}

// Access the platform preference after mount so SSR and the first render match.
function useReducedMotion() {
  const [reduced, setReduced] = useState(true)
  useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener?: (name: string, fn: () => void) => void
        removeEventListener?: (name: string, fn: () => void) => void
      }
      const media = (globalThis as { matchMedia?: (query: string) => Media }).matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      let timer: ReturnType<typeof setTimeout> | undefined
      const update = () => {if(timer!==undefined)clearTimeout(timer); timer=setTimeout(()=>setReduced(media.matches),0)}
      setReduced(media.matches)
      media.addEventListener?.('change', update)
      return () => {if(timer!==undefined)clearTimeout(timer);media.removeEventListener?.('change', update)}
    }
    let active = true
    const handle = (value: boolean) => { if (active) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', handle)
    AccessibilityInfo.isReduceMotionEnabled().then(handle, () => handle(true))
    return () => { active = false; sub.remove() }
  }, [])
  return reduced
}

function Hit({ label, announce, press, hint, selected, disabled, fill, wrap, children, hold, reduced }: {
  label: string
  announce?: boolean
  press: () => void
  hold?: () => void
  hint?: string
  selected?: boolean
  disabled?: boolean
  fill?: ViewStyle
  wrap?: ViewStyle
  children: ReactNode
  reduced: boolean
}) {
  const frame = useShift(selected, reduced)
  const [zoom] = useState(() => new Animated.Value(1))
  const animate = (toValue: number) => {
    if (reduced) return
    Animated.spring(zoom, { toValue, useNativeDriver: Platform.OS !== 'web', damping: 17, stiffness: 390, mass: .68 }).start()
  }
  useEffect(() => {
    if (reduced) zoom.setValue(1)
    return () => zoom.stopAnimation()
  }, [reduced, zoom])
  return <Pressable role="button" disabled={disabled} aria-pressed={selected}
    accessibilityHint={hint} accessibilityLabel={announce || Platform.OS !== 'web' ? label : undefined}
    onPress={press} onLongPress={hold} onPressIn={() => animate(.966)} onPressOut={() => animate(1)}
    style={({ pressed }) => [wrap, { minHeight: 44, minWidth: 44, justifyContent: 'center', opacity: disabled ? .5 : pressed ? .74 : 1 }]}>
    <Animated.View pointerEvents="none" style={[{ justifyContent: 'center', alignItems: 'center', minHeight: 44 }, fill, { transform: [{scale: Animated.multiply(zoom,frame.interpolate({inputRange:[0,1],outputRange:[1,selected?.978:1]}))}] }]}>
      {children}
    </Animated.View>
  </Pressable>
}


// Only the changed value moves. A new selection interrupts the previous spring.
function useShift(key: unknown, reduced: boolean) {
  const [offset] = useState(() => new Animated.Value(0))
  const previous = useRef(key)
  useEffect(() => {
    if (reduced) offset.setValue(0)
    if (!Object.is(previous.current,key) && !reduced) {
      offset.setValue(1)
      Animated.spring(offset,{toValue:0,velocity:0,stiffness:224,damping:21,mass:.78,useNativeDriver:Platform.OS!=='web',isInteraction:false}).start()
    }
    previous.current = key
    return () => offset.stopAnimation()
  },[offset,key,reduced])
  return offset
}

export type UpgradePlanProps = Theme & {
  title: string
  items: readonly string[]
  onUpgrade?: (period: string) => void
  value?: number
  onChange?: (next: number) => void
}

export function UpgradePlan({
  title, items, onUpgrade, value, onChange,
  dark = false, accent = '#ff5425', radius = 14,
}: UpgradePlanProps) {
  const reduced = useReducedMotion()
  const ink = dark ? '#fbfaf9' : '#151622'
  const muted = dark ? '#c1c1c8' : '#54545f'
  const line = dark ? '#3d3d44' : '#e5e5ea'
  const well = dark ? '#2c2d42' : '#e5e3f2'
  const base = dark ? '#1a1b29' : '#f5f4ff'
  const bold = foreground(accent)
  const corner = Math.max(0, radius - 4)
  const [local, setLocal] = useState<number>(1)
  const v = value ?? local
  const change = (next: number) => {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  const [plan,setPlan]=useState(false)
  const rise = useShift(v, reduced)
  return (
    <View style={{width:"100%",maxWidth:304,alignSelf:"center",gap:12,padding:14,backgroundColor:base,borderRadius:radius+5,borderColor:line,borderWidth:1}}>
      <View style={{width:"100%",position:"absolute",height:92,top:0,right:0,overflow:"hidden",borderTopRightRadius:radius+5,borderTopLeftRadius:radius+5}} aria-hidden pointerEvents="none">{Array.from({length:13},(_,i)=>(<View key={i} style={{width:140,height:140,borderWidth:2,borderColor:accent,borderRadius:78,right:-78+i*4,top:-84+i*3,position:"absolute",opacity:.08+i*.011}} aria-hidden pointerEvents="none"/>))}</View>
      <View style={{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between'}}>
        <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:15,fontWeight:'700',flexShrink:1,letterSpacing:-.3}}>{title}</Text>
        <View style={{backgroundColor:accent,paddingHorizontal:9,paddingVertical:5,borderRadius:18,maxWidth:"74%"}}>
          <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:bold,fontSize:11,fontWeight:'700',flexShrink:1}}>{"PRO"}</Text>
        </View>
      </View>
      <View style={{flexDirection:"row",gap:0,borderRadius:28,backgroundColor:well,paddingHorizontal:4}}>
        {items.map((item,i)=>(
        <Hit key={i} reduced={reduced} label={item} press={()=>{change(i);setPlan(false)}} fill={{backgroundColor:(v===i)?base:"transparent",borderRadius:22,paddingHorizontal:4,minHeight:38,borderWidth:1,borderColor:v===i?accent:"transparent"}} wrap={{flex:1}} selected={v===i}>
          <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:(v===i)?ink:muted,fontSize:12,fontWeight:'700',flexShrink:1,textAlign:'center'}}>{item}</Text>
        </Hit>
        ))}
      </View>
      <View style={{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between'}}>
        <View style={{flexShrink:1}}><Animated.View style={{opacity:rise.interpolate({inputRange:[0,1],outputRange:[1,.34]}),transform:[{translateY:Animated.multiply(rise,7)},{scale:rise.interpolate({inputRange:[0,1],outputRange:[1,.95]})}]}}><Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:33,fontWeight:'700',flexShrink:1,letterSpacing:-1,fontVariant:['tabular-nums']}}>{v===0?"$12":"$96"}</Text></Animated.View></View>
        <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:muted,fontSize:12,fontWeight:'500',flexShrink:1}}>{v===0?"per month":"per year · save $48"}</Text>
      </View>
      <Hit reduced={reduced} label={plan?"Review again":"Upgrade"} press={()=>{if(!plan)onUpgrade?.(items[v]);setPlan(!plan)}} fill={{backgroundColor:accent,borderRadius:26,paddingHorizontal:10}} >
        <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:bold,fontSize:13,fontWeight:'700',flexShrink:1,textAlign:'center'}}>{plan?"Review again":"Upgrade"}</Text>
      </Hit>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <UpgradePlan {...theme} title="Riff Studio" items={["Monthly","Yearly"]} />
}
