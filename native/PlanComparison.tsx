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
// https://riffui.com/components/plan-comparison/

import { useRef, useState, useEffect, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Platform, View, Pressable, Text, type ViewStyle } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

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

export type PlanComparisonProps = Theme & {
  title: string
  items: readonly string[]
  value?: number
  onChange?: (next: number) => void
}

export function PlanComparison({
  title, items, value, onChange,
  dark = false, accent = '#ff5425', radius = 14,
}: PlanComparisonProps) {
  const reduced = useReducedMotion()
  const ink = dark ? '#fbfaf9' : '#18181d'
  const muted = dark ? '#c1c1c8' : '#54545f'
  const line = dark ? '#3d3d44' : '#e5e5ea'
  const base = dark ? '#1d1d23' : '#ffffff'
  const corner = Math.max(0, radius - 4)
  const [local, setLocal] = useState<number>(1)
  const v = value ?? local
  const change = (next: number) => {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  const result = ["$0","$12","$28"][v] ?? ""
  return (
    <View style={{width:"100%",maxWidth:304,alignSelf:"center",gap:8,padding:14,backgroundColor:base,borderRadius:radius+5,borderColor:line,borderWidth:1}}>
      <View style={{width:"100%",position:"absolute",height:92,top:0,right:0,overflow:"hidden",borderTopRightRadius:radius+5,borderTopLeftRadius:radius+5}} aria-hidden pointerEvents="none">{Array.from({length:13},(_,i)=>(<View key={i} style={{width:10,height:120,borderRadius:32,backgroundColor:accent,right:-18+i*19,top:-90+Math.sin(i*.72)*21,position:"absolute",opacity:.13,transform:[{rotate:"-34deg"}]}} aria-hidden pointerEvents="none"/>))}</View>
      <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:15,fontWeight:'700',flexShrink:1,letterSpacing:-.3}}>{title}</Text>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
        <Hit reduced={reduced} label={items[0]} press={()=>{change(0)}} fill={{paddingVertical:12,borderWidth:2,borderColor:v===0?accent:line,borderRadius:corner}} wrap={{flex:1}} selected={v===0}>
          <View style={{gap:4,alignItems:'center'}}>
            <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:12,fontWeight:'600',flexShrink:1}}>{items[0]}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:17,fontWeight:'700',flexShrink:1}}>{"$0"}</Text>
          </View>
        </Hit>
        <Hit reduced={reduced} label={items[1]} press={()=>{change(1)}} fill={{paddingVertical:12,borderWidth:2,borderColor:v===1?accent:line,borderRadius:corner}} wrap={{flex:1}} selected={v===1}>
          <View style={{gap:4,alignItems:'center'}}>
            <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:12,fontWeight:'600',flexShrink:1}}>{items[1]}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:17,fontWeight:'700',flexShrink:1}}>{"$12"}</Text>
          </View>
        </Hit>
        <Hit reduced={reduced} label={items[2]} press={()=>{change(2)}} fill={{paddingVertical:12,borderWidth:2,borderColor:v===2?accent:line,borderRadius:corner}} wrap={{flex:1}} selected={v===2}>
          <View style={{gap:4,alignItems:'center'}}>
            <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:12,fontWeight:'600',flexShrink:1}}>{items[2]}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:17,fontWeight:'700',flexShrink:1}}>{"$28"}</Text>
          </View>
        </Hit>
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:muted,fontSize:12,fontWeight:'500',flexShrink:1}}>{items[v]+"  ·  "+result}</Text>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <PlanComparison {...theme} title="Choose a plan" items={["Solo","Studio","Team"]} />
}
