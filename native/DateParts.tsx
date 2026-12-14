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

// Category: Controls
// https://riffui.com/components/date-parts/

import { useRef, useState, useEffect } from 'react'
import { AccessibilityInfo, Animated, Platform, View, Text, TextInput } from 'react-native'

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

export type DatePartsProps = Theme & {
  title: string
  value?: string
  onChange?: (next: string) => void
}

export function DateParts({
  title, value, onChange,
  dark = false, accent = '#ff5425', radius = 14,
}: DatePartsProps) {
  const reduced = useReducedMotion()
  const ink = dark ? '#fbfaf9' : '#18181d'
  const muted = dark ? '#c1c1c8' : '#54545f'
  const line = dark ? '#3d3d44' : '#e5e5ea'
  const well = dark ? '#303037' : '#f2f2f5'
  const base = dark ? '#1d1d23' : '#ffffff'
  const corner = Math.max(0, radius - 4)
  const [local, setLocal] = useState<string>("2026-07-12")
  const v = value ?? local
  const change = (next: string) => {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  const text = v.trim()
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(text)&&Number.isFinite(Date.parse(text))&&new Date(text).toISOString().startsWith(text)

  const rise = useShift(v, reduced)
  return (
    <View style={{width:"100%",maxWidth:304,alignSelf:"center",gap:12,padding:14,backgroundColor:base,borderRadius:radius+5,borderColor:line,borderWidth:1}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between'}}>
        <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:15,fontWeight:'700',flexShrink:1,letterSpacing:-.3}}>{title}</Text>
        <Animated.View style={{transform:[{scale:rise.interpolate({inputRange:[0,1],outputRange:[1,.84]})}]}}><View style={{borderWidth:1,width:20,height:20,borderRadius:20,justifyContent:"center",alignItems:"center",borderColor:valid?accent:muted}} aria-hidden pointerEvents="none"><Text style={{fontSize:12,color:ink,fontWeight:"600",flexShrink:1}} numberOfLines={1} adjustsFontSizeToFit>{valid?"✓":"–"}</Text></View></Animated.View>
      </View>
      <TextInput accessibilityLabel={title} value={v} onChangeText={change} placeholder={"YYYY-MM-DD"} placeholderTextColor={muted} autoCapitalize="none" autoCorrect={false} style={{color:ink,fontSize:20,fontWeight:"600",letterSpacing:-.55,borderBottomWidth:1,borderBottomColor:line,paddingHorizontal:1,minHeight:46}}/>
      <Animated.View style={{opacity:rise.interpolate({inputRange:[0,1],outputRange:[1,.48]}),transform:[{translateX:Animated.multiply(rise,-11)}]}}><View style={{flexDirection:"row",alignItems:"center",gap:6}}><View style={{justifyContent:"center",alignItems:"center",height:42,minWidth:48,paddingHorizontal:7,borderRadius:corner,borderWidth:1,borderColor:line,backgroundColor:base}}><Text style={{fontSize:18,color:ink,fontWeight:"600",flexShrink:1,letterSpacing:-.8}} numberOfLines={1} adjustsFontSizeToFit>{valid?text.slice(-2):"—"}</Text></View><Text style={{fontSize:14,color:ink,fontWeight:"600",flexShrink:1}} numberOfLines={1} adjustsFontSizeToFit>{valid?new Date(text).toLocaleDateString("en-US",{month:"long",year:"numeric",timeZone:"UTC"}):"YYYY-MM-DD"}</Text></View></Animated.View>
      <Animated.View style={{opacity:rise.interpolate({inputRange:[0,1],outputRange:[1,.48]}),transform:[{translateX:Animated.multiply(rise,-11)}]}}><Text numberOfLines={2} adjustsFontSizeToFit  style={{color:muted,fontSize:12,fontWeight:'500',flexShrink:1}}>{valid?(["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(text).getUTCDay()]):("Use a real YYYY-MM-DD date")}</Text></Animated.View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <DateParts {...theme} title="Calendar date" />
}
