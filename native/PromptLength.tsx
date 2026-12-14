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

// Category: Agents
// https://riffui.com/components/prompt-length/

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

export type PromptLengthProps = Theme & {
  title: string
  value?: string
  onChange?: (next: string) => void
}

export function PromptLength({
  title, value, onChange,
  dark = false, accent = '#ff5425', radius = 14,
}: PromptLengthProps) {
  const reduced = useReducedMotion()
  const ink = dark ? '#fbfaf9' : '#18181d'
  const muted = dark ? '#c1c1c8' : '#54545f'
  const line = dark ? '#3d3d44' : '#e5e5ea'
  const well = dark ? '#303037' : '#f2f2f5'
  const base = dark ? '#1d1d23' : '#ffffff'
  const corner = Math.max(0, radius - 4)
  const [local, setLocal] = useState<string>("Summarize this document")
  const v = value ?? local
  const change = (next: string) => {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  const count=Array.from(v).length
  const fraction = Math.max(0, Math.min(1, count/160))
  const [fill] = useState(() => new Animated.Value(fraction))
  useEffect(() => {
    if (reduced) { fill.setValue(fraction); return }
    const slide = Animated.spring(fill, { toValue:fraction, stiffness:180, damping:23, mass:.75, useNativeDriver:false, isInteraction:false })
    slide.start()
    return () => slide.stop()
  }, [fill, fraction, reduced])
  const rise = useShift(v, reduced)
  return (
    <View style={{width:"100%",maxWidth:304,alignSelf:"center",gap:8,padding:14,backgroundColor:base,borderRadius:radius+5,borderColor:line,borderWidth:1}}>
      <Animated.View style={{opacity:rise.interpolate({inputRange:[0,1],outputRange:[1,.48]}),transform:[{translateX:Animated.multiply(rise,-11)}]}}><View style={{flexDirection:"row",alignItems:"center",gap:6}}>{Array.from({length:16},(_,i)=>(<View key={i} style={{flex:1,height:14,borderRadius:4,backgroundColor:(i<count/10)?accent:line}} aria-hidden pointerEvents="none"/>))}</View></Animated.View>
      <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:15,fontWeight:'700',flexShrink:1,letterSpacing:-.3}}>{title}</Text>
      <TextInput accessibilityLabel={title} value={v} onChangeText={change} placeholder={"Write a sample"} placeholderTextColor={muted} multiline style={{backgroundColor:well,color:ink,fontSize:15,borderRadius:corner,paddingHorizontal:12,minHeight:44}}/>
      <View style={{height:7,backgroundColor:line,borderRadius:20,overflow:'hidden'}}>
        <Animated.View style={{height:"100%",borderRadius:20,backgroundColor:accent,width:fill.interpolate({inputRange:[0,1],outputRange:["0%","100%"],extrapolate:"clamp"})}}/>
      </View>
      <View style={{padding:12,borderRadius:corner,borderBottomLeftRadius:3,backgroundColor:well}}>
        <Animated.View style={{opacity:rise.interpolate({inputRange:[0,1],outputRange:[1,.48]}),transform:[{translateX:Animated.multiply(rise,-11)}]}}><Text numberOfLines={3} adjustsFontSizeToFit  style={{color:ink,fontSize:13,fontWeight:'500',flexShrink:1}}>{count+" / 160 characters"}</Text></Animated.View>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <PromptLength {...theme} title="Prompt length" />
}
