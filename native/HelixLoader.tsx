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
// https://riffui.com/components/helix-loader/

import { useRef, useState, useEffect, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, View, Pressable, Text, type ViewStyle } from 'react-native'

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

export type HelixLoaderProps = Theme & {
  title: string
  value?: boolean
  onChange?: (next: boolean) => void
}

export function HelixLoader({
  title, value, onChange,
  dark = false, accent = '#ff5425', radius = 14,
}: HelixLoaderProps) {
  const reduced = useReducedMotion()
  const well = dark ? "#303037" : "#f2f2f5"
  const ink = dark ? '#fbfaf9' : '#18181d'
  const muted = dark ? '#c1c1c8' : '#54545f'
  const line = dark ? '#3d3d44' : '#e5e5ea'
  const base = dark ? '#1d1d23' : '#ffffff'
  const [local, setLocal] = useState<boolean>(true)
  const v = value ?? local
  const change = (next: boolean) => {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  const curve = useLoop(v && !reduced, 2100)
  return (
    <View style={{width:"100%",maxWidth:304,alignSelf:"center",gap:12}}>
      <Hit reduced={reduced} label={title+(v?', pause':', play')} press={()=>{change(!v)}} fill={{gap:10,padding:14,borderRadius:radius+5}} wrap={{width:'100%'}} selected={v}>
        <View style={{gap:10,minWidth:0,maxWidth:'100%',alignItems:'center'}}>
          <View style={{height:86,transform:[{scale:1.22}],alignItems:'center',justifyContent:'center',alignSelf:'stretch'}} aria-hidden>
            <View style={{flexDirection:'row',alignItems:'center',gap:5}}>
              <View style={{width:8,height:8}}>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:ink,borderRadius:5,transform:[{translateY:curve([17.0,7.771,-8.5,-16.271,-17.0,-16.271,-8.5,7.771,17.0])}]}}>
                </Animated.View>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:accent,borderRadius:5,transform:[{translateY:curve([-17.0,-16.271,-8.5,7.771,17.0,7.771,-8.5,-16.271,-17.0])}]}}>
                </Animated.View>
              </View>
              <View style={{width:8,height:8}}>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:ink,borderRadius:5,transform:[{translateY:curve([7.771,17.0,7.771,-8.5,-16.271,-17.0,-16.271,-8.5,7.771])}]}}>
                </Animated.View>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:accent,borderRadius:5,transform:[{translateY:curve([-16.271,-17.0,-16.271,-8.5,7.771,17.0,7.771,-8.5,-16.271])}]}}>
                </Animated.View>
              </View>
              <View style={{width:8,height:8}}>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:ink,borderRadius:5,transform:[{translateY:curve([-8.5,7.771,17.0,7.771,-8.5,-16.271,-17.0,-16.271,-8.5])}]}}>
                </Animated.View>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:accent,borderRadius:5,transform:[{translateY:curve([-8.5,-16.271,-17.0,-16.271,-8.5,7.771,17.0,7.771,-8.5])}]}}>
                </Animated.View>
              </View>
              <View style={{width:8,height:8}}>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:ink,borderRadius:5,transform:[{translateY:curve([-16.271,-8.5,7.771,17.0,7.771,-8.5,-16.271,-17.0,-16.271])}]}}>
                </Animated.View>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:accent,borderRadius:5,transform:[{translateY:curve([7.771,-8.5,-16.271,-17.0,-16.271,-8.5,7.771,17.0,7.771])}]}}>
                </Animated.View>
              </View>
              <View style={{width:8,height:8}}>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:ink,borderRadius:5,transform:[{translateY:curve([-17.0,-16.271,-8.5,7.771,17.0,7.771,-8.5,-16.271,-17.0])}]}}>
                </Animated.View>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:accent,borderRadius:5,transform:[{translateY:curve([17.0,7.771,-8.5,-16.271,-17.0,-16.271,-8.5,7.771,17.0])}]}}>
                </Animated.View>
              </View>
              <View style={{width:8,height:8}}>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:ink,borderRadius:5,transform:[{translateY:curve([-16.271,-17.0,-16.271,-8.5,7.771,17.0,7.771,-8.5,-16.271])}]}}>
                </Animated.View>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:accent,borderRadius:5,transform:[{translateY:curve([7.771,17.0,7.771,-8.5,-16.271,-17.0,-16.271,-8.5,7.771])}]}}>
                </Animated.View>
              </View>
              <View style={{width:8,height:8}}>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:ink,borderRadius:5,transform:[{translateY:curve([-8.5,-16.271,-17.0,-16.271,-8.5,7.771,17.0,7.771,-8.5])}]}}>
                </Animated.View>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:accent,borderRadius:5,transform:[{translateY:curve([-8.5,7.771,17.0,7.771,-8.5,-16.271,-17.0,-16.271,-8.5])}]}}>
                </Animated.View>
              </View>
              <View style={{width:8,height:8}}>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:ink,borderRadius:5,transform:[{translateY:curve([7.771,-8.5,-16.271,-17.0,-16.271,-8.5,7.771,17.0,7.771])}]}}>
                </Animated.View>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:accent,borderRadius:5,transform:[{translateY:curve([-16.271,-8.5,7.771,17.0,7.771,-8.5,-16.271,-17.0,-16.271])}]}}>
                </Animated.View>
              </View>
              <View style={{width:8,height:8}}>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:ink,borderRadius:5,transform:[{translateY:curve([17.0,7.771,-8.5,-16.271,-17.0,-16.271,-8.5,7.771,17.0])}]}}>
                </Animated.View>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:accent,borderRadius:5,transform:[{translateY:curve([-17.0,-16.271,-8.5,7.771,17.0,7.771,-8.5,-16.271,-17.0])}]}}>
                </Animated.View>
              </View>
              <View style={{width:8,height:8}}>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:ink,borderRadius:5,transform:[{translateY:curve([7.771,17.0,7.771,-8.5,-16.271,-17.0,-16.271,-8.5,7.771])}]}}>
                </Animated.View>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:accent,borderRadius:5,transform:[{translateY:curve([-16.271,-17.0,-16.271,-8.5,7.771,17.0,7.771,-8.5,-16.271])}]}}>
                </Animated.View>
              </View>
              <View style={{width:8,height:8}}>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:ink,borderRadius:5,transform:[{translateY:curve([-8.5,7.771,17.0,7.771,-8.5,-16.271,-17.0,-16.271,-8.5])}]}}>
                </Animated.View>
                <Animated.View  style={{width:8,height:8,position:'absolute',backgroundColor:accent,borderRadius:5,transform:[{translateY:curve([-8.5,-16.271,-17.0,-16.271,-8.5,7.771,17.0,7.771,-8.5])}]}}>
                </Animated.View>
              </View>
            </View>
          </View>
          <View style={{flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:12,paddingVertical:7,borderRadius:18,backgroundColor:well}}>
            <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:15,fontWeight:'700',flexShrink:1,letterSpacing:-.3}}>{title}</Text>
            <View aria-hidden style={{width:6,height:6,borderRadius:50,backgroundColor:v?accent:muted}}/>
            <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:muted,fontSize:12,fontWeight:'500',flexShrink:1}}>{v?'Pause':'Play'}</Text>
          </View>
        </View>
      </Hit>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <HelixLoader {...theme} title="Encoding" />
}
