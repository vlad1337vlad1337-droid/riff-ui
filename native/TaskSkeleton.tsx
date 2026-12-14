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

// Category: Loading
// https://riffui.com/components/task-skeleton/

import { useRef, useState, useEffect, type ReactNode } from 'react'
import { Image, AccessibilityInfo, Animated, Easing, Platform, View, Pressable, Text, type ViewStyle } from 'react-native'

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

function useLoop(active: boolean, duration: number) {
  const [phase] = useState(() => new Animated.Value(0))
  useEffect(() => {
    if (!active) {
      phase.setValue(.34)
      return
    }
    phase.setValue(0)
    const animation = Animated.loop(Animated.timing(phase, {
      toValue: 1, duration, easing: Easing.linear, isInteraction: false,
      useNativeDriver: Platform.OS !== 'web',
    }))
    animation.start()
    return () => animation.stop()
  }, [phase, active, duration])
  return (values: number[]) => phase.interpolate({
    inputRange: values.map((_, i) => i / (values.length - 1)), outputRange: values,
  })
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

export type TaskSkeletonProps = Theme & {
  photos?: readonly string[]
  title: string
  value?: boolean
  onChange?: (next: boolean) => void
}

export function TaskSkeleton({
  photos = [], title, value, onChange,
  dark = false, accent = '#ff5425', radius = 14,
}: TaskSkeletonProps) {
  const reduced = useReducedMotion()
  const ink = dark ? '#fbfaf9' : '#18181d'
  const line = dark ? '#3d3d44' : '#e5e5ea'
  const well = dark ? '#303037' : '#f2f2f5'
  const base = dark ? '#1d1d23' : '#ffffff'
  const bold = foreground(accent)
  const [local, setLocal] = useState<boolean>(true)
  const v = value ?? local
  const change = (next: boolean) => {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  const curve = useLoop(v && !reduced, 1600)
  return (
    <View style={{width:"100%",maxWidth:304,alignSelf:"center",gap:12}}>
      <Hit reduced={reduced} label={title+(v?', reveal':', show skeleton')} press={()=>{change(!v)}} fill={{borderRadius:radius+5,padding:14,borderWidth:1,borderColor:line,backgroundColor:base}} selected={v}>
        <View style={{gap:12,width:'100%'}}>
          <View style={{gap:4}}>
            <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
              <Animated.View aria-hidden={v} style={{width:18,height:18,opacity:v?curve([0.67, 0.95, 0.8, 0.67, 0.52, 0.47, 0.54, 0.67]):1,borderRadius:10,backgroundColor:v?line:accent,alignItems:'center',justifyContent:'center'}}>{v?null:(<Text numberOfLines={1} adjustsFontSizeToFit  style={{color:bold,fontSize:12,fontWeight:'600',flexShrink:1,textAlign:"center"}}>{"✓"}</Text>)}</Animated.View>
              <View style={{gap:4,flex:1,minWidth:0}}>
                <Animated.View aria-hidden={v} style={{width:'100%',height:18,opacity:v?curve([0.95, 0.8, 0.67, 0.52, 0.47, 0.54, 0.67, 0.95]):1,borderRadius:5,backgroundColor:v?line:'transparent',alignItems:'flex-start',justifyContent:'center'}}>{v?null:(<Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:12,fontWeight:'600',flexShrink:1,textAlign:"center"}}>{"Sketch"}</Text>)}</Animated.View>
              </View>
              <Animated.View aria-hidden={v} style={{width:34,height:34,opacity:v?curve([0.8, 0.67, 0.52, 0.47, 0.54, 0.67, 0.95, 0.8]):1,borderRadius:20,backgroundColor:v?line:well,alignItems:'center',justifyContent:'center'}}>{v?null:(<Portrait uri={photos[0]} size={34}/>)}</Animated.View>
            </View>
            <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
              <Animated.View aria-hidden={v} style={{width:18,height:18,opacity:v?curve([0.67, 0.52, 0.47, 0.54, 0.67, 0.95, 0.8, 0.67]):1,borderRadius:10,backgroundColor:v?line:accent,alignItems:'center',justifyContent:'center'}}>{v?null:(<Text numberOfLines={1} adjustsFontSizeToFit  style={{color:bold,fontSize:12,fontWeight:'600',flexShrink:1,textAlign:"center"}}>{"✓"}</Text>)}</Animated.View>
              <View style={{gap:4,flex:1,minWidth:0}}>
                <Animated.View aria-hidden={v} style={{width:'100%',height:18,opacity:v?curve([0.52, 0.47, 0.54, 0.67, 0.95, 0.8, 0.67, 0.52]):1,borderRadius:5,backgroundColor:v?line:'transparent',alignItems:'flex-start',justifyContent:'center'}}>{v?null:(<Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:12,fontWeight:'600',flexShrink:1,textAlign:"center"}}>{"Prototype"}</Text>)}</Animated.View>
              </View>
              <Animated.View aria-hidden={v} style={{width:34,height:34,opacity:v?curve([0.47, 0.54, 0.67, 0.95, 0.8, 0.67, 0.52, 0.47]):1,borderRadius:20,backgroundColor:v?line:well,alignItems:'center',justifyContent:'center'}}>{v?null:(<Portrait uri={photos[1]} size={34}/>)}</Animated.View>
            </View>
            <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
              <Animated.View aria-hidden={v} style={{width:18,height:18,opacity:v?curve([0.54, 0.67, 0.95, 0.8, 0.67, 0.52, 0.47, 0.54]):1,borderRadius:10,backgroundColor:v?line:well,alignItems:'center',justifyContent:'center'}}>{v?null:(<Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:12,fontWeight:'600',flexShrink:1,textAlign:"center"}}>{"✓"}</Text>)}</Animated.View>
              <View style={{gap:4,flex:1,minWidth:0}}>
                <Animated.View aria-hidden={v} style={{width:'100%',height:18,opacity:v?curve([0.67, 0.95, 0.8, 0.67, 0.52, 0.47, 0.54, 0.67]):1,borderRadius:5,backgroundColor:v?line:'transparent',alignItems:'flex-start',justifyContent:'center'}}>{v?null:(<Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:12,fontWeight:'600',flexShrink:1,textAlign:"center"}}>{"Test"}</Text>)}</Animated.View>
              </View>
              <Animated.View aria-hidden={v} style={{width:34,height:34,opacity:v?curve([0.95, 0.8, 0.67, 0.52, 0.47, 0.54, 0.67, 0.95]):1,borderRadius:20,backgroundColor:v?line:well,alignItems:'center',justifyContent:'center'}}>{v?null:(<Portrait uri={photos[2]} size={34}/>)}</Animated.View>
            </View>
          </View>
          <View style={{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between'}}>
            <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:15,fontWeight:'700',flexShrink:1,letterSpacing:-.3}}>{title}</Text>
            <View style={{backgroundColor:well,paddingHorizontal:9,paddingVertical:5,borderRadius:18,maxWidth:"74%"}}>
              <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:11,fontWeight:'700',flexShrink:1}}>{v?'Reveal':'Preview'}</Text>
            </View>
          </View>
        </View>
      </Hit>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <TaskSkeleton {...theme} photos={previewPhotos} title="Checklist" />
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
