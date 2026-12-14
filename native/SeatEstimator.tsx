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
// https://riffui.com/components/seat-estimator/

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

export type SeatEstimatorProps = Theme & {
  title: string
  value?: number
  onChange?: (next: number) => void
}

export function SeatEstimator({
  title, value, onChange,
  dark = false, accent = '#ff5425', radius = 14,
}: SeatEstimatorProps) {
  const reduced = useReducedMotion()
  const ink = dark ? '#fbfaf9' : '#18181d'
  const muted = dark ? '#c1c1c8' : '#54545f'
  const line = dark ? '#3d3d44' : '#e5e5ea'
  const well = dark ? '#303037' : '#f2f2f5'
  const base = dark ? '#1d1d23' : '#ffffff'
  const bold = foreground(accent)
  const corner = Math.max(0, radius - 4)
  const [local, setLocal] = useState<number>(4)
  const v = value ?? local
  const change = (next: number) => {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  const num = Math.max(1, Math.min(30,Math.round(v)))

  const fraction = Math.max(0, Math.min(1, (num - 1)/29))
  const [fill] = useState(() => new Animated.Value(fraction))
  useEffect(() => {
    if (reduced) { fill.setValue(fraction); return }
    const slide = Animated.spring(fill, { toValue:fraction, stiffness:180, damping:23, mass:.75, useNativeDriver:false, isInteraction:false })
    slide.start()
    return () => slide.stop()
  }, [fill, fraction, reduced])
  const rise = useShift(v, reduced)
  return (
    <View style={{width:"100%",maxWidth:304,alignSelf:"center",gap:12,padding:14,backgroundColor:base,borderRadius:radius+5,borderColor:line,borderWidth:1}}>
      <Animated.View style={{opacity:rise.interpolate({inputRange:[0,1],outputRange:[1,.48]}),transform:[{translateX:Animated.multiply(rise,-11)}]}}><View style={{flexDirection:"row",alignItems:"center",gap:6}}>{Array.from({length:10},(_,i)=>(<View key={i} style={{flex:1,height:14,borderRadius:4,backgroundColor:(i<num/3)?accent:line}} aria-hidden pointerEvents="none"/>))}</View></Animated.View>
      <View style={{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between'}}>
        <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:15,fontWeight:'700',flexShrink:1,letterSpacing:-.3}}>{title}</Text>
        <View style={{backgroundColor:well,paddingHorizontal:9,paddingVertical:5,borderRadius:18,maxWidth:"74%"}}>
          <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:11,fontWeight:'700',flexShrink:1}}>{num+" / 30"}</Text>
        </View>
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:muted,fontSize:12,fontWeight:'500',flexShrink:1}}>{"$12 per seat"}</Text>
      <View style={{flexShrink:1}}><Animated.View style={{opacity:rise.interpolate({inputRange:[0,1],outputRange:[1,.34]}),transform:[{translateY:Animated.multiply(rise,7)},{scale:rise.interpolate({inputRange:[0,1],outputRange:[1,.95]})}]}}><Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:28,fontWeight:'700',flexShrink:1,letterSpacing:-1,fontVariant:['tabular-nums']}}>{"$"+num*12+" / mo"}</Text></Animated.View></View>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
        <Hit reduced={reduced} label={"Decrease "+title} press={()=>{change(Math.max(1,num-1))}} fill={{backgroundColor:well,borderRadius:28,paddingHorizontal:6}} disabled={num<=1} announce>
          <StepMark plus={false} color={ink}/>
        </Hit>
        <View style={{gap:4,flex:1,minWidth:0}}>
          <View style={{height:7,backgroundColor:line,borderRadius:20,overflow:'hidden'}}>
            <Animated.View style={{height:"100%",borderRadius:20,backgroundColor:accent,width:fill.interpolate({inputRange:[0,1],outputRange:["0%","100%"],extrapolate:"clamp"})}}/>
          </View>
        </View>
        <Hit reduced={reduced} label={"Increase "+title} press={()=>{change(Math.min(30,num+1))}} fill={{backgroundColor:accent,borderRadius:28,paddingHorizontal:6}} disabled={num>=30} announce>
          <StepMark plus={true} color={bold}/>
        </Hit>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <SeatEstimator {...theme} title="Team seats" />
}
