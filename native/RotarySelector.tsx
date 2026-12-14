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
// https://riffui.com/components/rotary-selector/

import { useState, useEffect, useRef, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Platform, View, Pressable, Text, PanResponder, type ViewStyle } from 'react-native'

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

// Fixed-size strokes stay centred across fonts and text scaling.
function StepMark({plus,color}:{plus:boolean;color:string}){
  const stroke={backgroundColor:color,borderRadius:2}
  return <View accessibilityElementsHidden aria-hidden style={{width:18,height:18,justifyContent:'center',alignItems:'center'}}>
    <View style={[stroke,{width:16,height:2}]}/>
    {plus&&<View style={[stroke,{position:'absolute',height:16,width:2}]}/>}
  </View>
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

export type RotarySelectorProps = Theme & {
  title: string
  value?: number
  onChange?: (next: number) => void
}

export function RotarySelector({
  title, value, onChange,
  dark = false, accent = '#ff5425', radius = 14,
}: RotarySelectorProps) {
  const reduced = useReducedMotion()
  const ink = dark ? '#fbfaf9' : '#18181d'
  const muted = dark ? '#c1c1c8' : '#54545f'
  const line = dark ? '#3d3d44' : '#e5e5ea'
  const well = dark ? '#303037' : '#f2f2f5'
  const base = dark ? '#1d1d23' : '#ffffff'
  const bold = foreground(accent)
  const corner = Math.max(0, radius - 4)
  const [local, setLocal] = useState<number>(3)
  const v = value ?? local
  const change = (next: number) => {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  const start = useRef(v)
  const currentGesture = useRef({v, change})
  useEffect(() => { currentGesture.current = {v, change} })
  const [drag] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponder:(_,g)=>Math.abs(g.dx)>6 && Math.abs(g.dx)>Math.abs(g.dy),
    onPanResponderGrant:()=>{start.current=currentGesture.current.v},
    onPanResponderMove:(_,g)=>currentGesture.current.change(Math.max(0,Math.min(24,start.current+Math.round((g.dx)/6)))),
    onPanResponderTerminationRequest:()=>true,
  }))

  const rise = useShift(v, reduced)
  return (
    <View style={{width:"100%",maxWidth:304,alignSelf:"center",gap:12,padding:5}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between'}}>
        <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:15,fontWeight:'700',flexShrink:1,letterSpacing:-.3}}>{title}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:muted,fontSize:11,fontWeight:'500',flexShrink:1}}>{"Slide sideways"}</Text>
      </View>
      <View style={{alignItems:'center',justifyContent:'center',gap:6,height:92,backgroundColor:well,borderRadius:corner,overflow:'hidden',...(Platform.OS==='web'?{touchAction:"pan-y"}:{})}} {...drag.panHandlers}>
        <>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'0.0deg'}]}}>
            <Animated.View  style={{width:2,height:11,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'15.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'30.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'45.0deg'}]}}>
            <Animated.View  style={{width:2,height:11,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'60.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'75.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'90.0deg'}]}}>
            <Animated.View  style={{width:2,height:11,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'105.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'120.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'135.0deg'}]}}>
            <Animated.View  style={{width:2,height:11,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'150.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'165.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'180.0deg'}]}}>
            <Animated.View  style={{width:2,height:11,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'195.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'210.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'225.0deg'}]}}>
            <Animated.View  style={{width:2,height:11,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'240.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'255.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'270.0deg'}]}}>
            <Animated.View  style={{width:2,height:11,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'285.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'300.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'315.0deg'}]}}>
            <Animated.View  style={{width:2,height:11,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'330.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
          <View style={{position:'absolute',alignItems:'center',justifyContent:'flex-start',width:10,height:80,transform:[{rotate:'345.0deg'}]}}>
            <Animated.View  style={{width:2,height:7,backgroundColor:muted}}>
            </Animated.View>
          </View>
        </>
        <View style={{height:54,transform:[{rotate:v*15+'deg'}]}}>
          <View aria-hidden style={{width:10,height:10,borderRadius:50,backgroundColor:accent}}/>
        </View>
        <View aria-hidden style={{width:5,height:5,borderRadius:50,backgroundColor:ink,position:'absolute'}}/>
      </View>
      <View style={{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between'}}>
        <Hit reduced={reduced} label={"Decrease "+title} press={()=>{change(v-1)}} fill={{backgroundColor:well,borderRadius:28,paddingHorizontal:6}} disabled={v<=0} announce>
          <View style={{flexShrink:1}}><Animated.View style={{opacity:rise.interpolate({inputRange:[0,1],outputRange:[1,.34]}),transform:[{translateY:Animated.multiply(rise,7)},{scale:rise.interpolate({inputRange:[0,1],outputRange:[1,.95]})}]}}><StepMark plus={false} color={ink}/></Animated.View></View>
        </Hit>
        <View style={{flexShrink:1}}><Animated.View style={{opacity:rise.interpolate({inputRange:[0,1],outputRange:[1,.34]}),transform:[{translateY:Animated.multiply(rise,7)},{scale:rise.interpolate({inputRange:[0,1],outputRange:[1,.95]})}]}}><Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:18,fontWeight:'700',flexShrink:1}}>{(v*15)+"°"}</Text></Animated.View></View>
        <Hit reduced={reduced} label={"Increase "+title} press={()=>{change(v+1)}} fill={{backgroundColor:accent,borderRadius:28,paddingHorizontal:6}} disabled={v>=24} announce>
          <View style={{flexShrink:1}}><Animated.View style={{opacity:rise.interpolate({inputRange:[0,1],outputRange:[1,.34]}),transform:[{translateY:Animated.multiply(rise,7)},{scale:rise.interpolate({inputRange:[0,1],outputRange:[1,.95]})}]}}><StepMark plus={true} color={bold}/></Animated.View></View>
        </Hit>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <RotarySelector {...theme} title="Bearing" />
}
