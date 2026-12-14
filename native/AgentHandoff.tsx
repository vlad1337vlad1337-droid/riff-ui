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
// https://riffui.com/components/agent-handoff/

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

export type AgentHandoffProps = Theme & {
  title: string
  items: readonly string[]
  value?: number
  onChange?: (next: number) => void
}

export function AgentHandoff({
  title, items, value, onChange,
  dark = false, accent = '#ff5425', radius = 14,
}: AgentHandoffProps) {
  const reduced = useReducedMotion()
  const muted = dark ? "#c1c1c8" : "#54545f"
  const ink = dark ? '#fbfaf9' : '#18181d'
  const line = dark ? '#3d3d44' : '#e5e5ea'
  const well = dark ? '#303037' : '#f2f2f5'
  const base = dark ? '#1d1d23' : '#ffffff'
  const bold = foreground(accent)
  const corner = Math.max(0, radius - 4)
  const [local, setLocal] = useState<number>(1)
  const v = value ?? local
  const change = (next: number) => {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }

  const rise = useShift(v, reduced)
  return (
    <View style={{width:"100%",maxWidth:304,alignSelf:"center",gap:10,padding:14,backgroundColor:base,borderRadius:radius+5,borderColor:line,borderWidth:1}}>
      <View style={{width:"100%",position:"absolute",height:92,top:0,right:0,overflow:"hidden",borderTopRightRadius:radius+5,borderTopLeftRadius:radius+5}} aria-hidden pointerEvents="none">{Array.from({length:13},(_,i)=>(<View key={i} style={{width:66,height:66,borderWidth:2,borderColor:accent,borderRadius:18,right:-8+i*7,top:-18-i*3,position:"absolute",opacity:.12,transform:[{rotate:(i*5+"deg")}]}} aria-hidden pointerEvents="none"/>))}</View>
      <Text style={{fontSize:15,color:ink,fontWeight:"600",flexShrink:1}} numberOfLines={1} adjustsFontSizeToFit>{title}</Text><View style={{flexDirection:"row",alignItems:"center",gap:6}}><View style={{justifyContent:"center",alignItems:"center",width:46,height:46,backgroundColor:accent,borderRadius:15}}><View style={{flexDirection:"row",alignItems:"center",gap:6,columnGap:3}}><View style={{width:5,height:15,backgroundColor:bold,borderRadius:6,transform:[{rotate:"14deg"}]}} aria-hidden pointerEvents="none"/><View style={{width:5,height:23,backgroundColor:bold,borderRadius:6,transform:[{rotate:"14deg"}]}} aria-hidden pointerEvents="none"/><View style={{width:5,height:14,backgroundColor:bold,borderRadius:6,transform:[{rotate:"14deg"}]}} aria-hidden pointerEvents="none"/></View></View><View style={{height:2,alignItems:"center",justifyContent:"center",backgroundColor:line,flex:1}}><Animated.View style={{width:9,height:9,borderRadius:10,backgroundColor:accent,transform:[{translateX:rise.interpolate({inputRange:[0,1],outputRange:[24,-24]})}]}}/></View><Animated.View style={{transform:[{rotate:rise.interpolate({inputRange:[0,1],outputRange:["0deg","-20deg"]})},{scale:rise.interpolate({inputRange:[0,1],outputRange:[1,.8]})}]}}><View style={{justifyContent:"center",alignItems:"center",width:46,height:46,backgroundColor:ink,borderRadius:28}}><Emblem color={base} index={v}/></View></Animated.View></View>
      <View style={{flexDirection:"row",gap:0,borderRadius:28,backgroundColor:well,paddingHorizontal:4}}>
        {items.map((item,i)=>(
        <Hit key={i} reduced={reduced} label={item} press={()=>{change(i)}} fill={{backgroundColor:(v===i)?base:"transparent",borderRadius:22,paddingHorizontal:4,minHeight:38,borderWidth:1,borderColor:v===i?accent:"transparent"}} wrap={{flex:1}} selected={v===i}>
          <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:(v===i)?ink:muted,fontSize:12,fontWeight:'700',flexShrink:1,textAlign:'center'}}>{item}</Text>
        </Hit>
        ))}
      </View>
      <View style={{padding:12,borderRadius:corner,backgroundColor:well}}>
        <Text numberOfLines={3} adjustsFontSizeToFit  style={{color:ink,fontSize:13,fontWeight:'500',flexShrink:1}}>{["Copy and tone","Layout and contrast","Interface logic"][v]}</Text>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <AgentHandoff {...theme} title="Hand off" items={["Writer","Design","Code"]} />
}

function Emblem({color,index=0}:{color:string;index?:number}){
  return <View aria-hidden pointerEvents="none" style={{width:24,height:24,alignItems:'center',justifyContent:'center'}}>
    {index===0&&<>
      <View style={{width:7,height:21,borderRadius:4,borderColor:color,borderWidth:2,transform:[{rotate:'39deg'}]}}/><View style={{position:'absolute',left:11,top:20,width:11,height:2,borderRadius:2,backgroundColor:color}}/>
    </>}
    {index===1&&<>
      {Array.from({length:6},(_,i)=><View key={i} style={{position:'absolute',width:24,height:11,borderRadius:8,borderColor:color,borderWidth:1.25,transform:[{rotate:i*30+'deg'}]}}/>)}
    </>}
    {index===2&&<>
      <View style={{flexDirection:'row',gap:6}}>
              {[-1,1].map(side=><View key={side} style={{width:10,height:10,borderLeftWidth:2,borderTopWidth:2,borderColor:color,transform:[{rotate:(side===1?135:-45)+'deg'}]}}/>)}
            </View><View style={{position:'absolute',width:2,height:18,backgroundColor:color,borderRadius:2,transform:[{rotate:'18deg'}]}}/>
    </>}
  </View>
}
