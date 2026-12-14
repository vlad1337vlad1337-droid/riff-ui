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

// Category: Menus
// https://riffui.com/components/command-palette/

import { useRef, useState, useEffect, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Platform, View, Pressable, Text, TextInput, type ViewStyle } from 'react-native'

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

export type CommandPaletteProps = Theme & {
  title: string
  items: readonly string[]
  value?: number
  onChange?: (next: number) => void
}

export function CommandPalette({
  title, items, value, onChange,
  dark = false, accent = '#ff5425', radius = 14,
}: CommandPaletteProps) {
  const reduced = useReducedMotion()
  const ink = dark ? '#fbfaf9' : '#18181d'
  const muted = dark ? '#c1c1c8' : '#54545f'
  const line = dark ? '#3d3d44' : '#e5e5ea'
  const well = dark ? '#303037' : '#f2f2f5'
  const base = dark ? '#1d1d23' : '#ffffff'
  const bold = foreground(accent)
  const corner = Math.max(0, radius - 4)
  const [local, setLocal] = useState<number>(-1)
  const v = value ?? local
  const change = (next: number) => {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  const [q,type]=useState("")
  const shown=items.map((item,i)=>({item,i})).filter(({item})=>item.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <View style={{width:"100%",maxWidth:304,alignSelf:"center",gap:0,paddingHorizontal:9,paddingVertical:6,backgroundColor:base,borderWidth:1,borderColor:line,borderRadius:radius+5}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between'}}>
        <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:15,fontWeight:'700',flexShrink:1,letterSpacing:-.3}}>{title}</Text>
        <View style={{backgroundColor:accent,paddingHorizontal:8,paddingVertical:3,borderRadius:6,maxWidth:"74%"}}>
          <Text numberOfLines={1} adjustsFontSizeToFit  style={{color:bold,fontSize:11,fontWeight:'700',flexShrink:1}}>{items[v]||String(shown.length)}</Text>
        </View>
      </View>
      <TextInput accessibilityLabel={title} value={q} onChangeText={type} placeholder={"Find a command"} placeholderTextColor={muted} onSubmitEditing={()=>{if(shown[0]){change(shown[0].i);type("")}}} style={{color:ink,fontSize:17,fontWeight:"600",letterSpacing:-.45,borderBottomWidth:1,borderBottomColor:line,paddingHorizontal:1,minHeight:44}}/>{shown.slice(0,4).map(({item,i})=>(<Hit key={i} reduced={reduced} label={item} press={()=>{change(i);type("")}} fill={{alignItems:"stretch",paddingHorizontal:9,borderRadius:corner,backgroundColor:v===i?well:base}} selected={v===i}>
        <View style={{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between'}}>
          <View style={{flexDirection:"row",alignItems:"center",gap:6,flexShrink:1}}><View style={{justifyContent:"center",alignItems:"center",height:28,width:28,borderRadius:7,backgroundColor:well,transform:[{scale:.85}]}}><Emblem color={ink} index={i}/></View><Text numberOfLines={1} adjustsFontSizeToFit  style={{color:ink,fontSize:13,fontWeight:'600',flexShrink:1}}>{item}</Text></View>
          {i===v&&<View aria-hidden style={{height:8,width:13,borderBottomWidth:2,borderLeftWidth:2,
            transform:[{rotate:'-45deg'}],marginRight:6,borderColor:ink}}/>}
        </View>
      </Hit>))}{shown.length===0?(<Text numberOfLines={2} adjustsFontSizeToFit  style={{color:muted,fontSize:12,fontWeight:'500',flexShrink:1}}>{"No matches"}</Text>):(null)}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <CommandPalette {...theme} title="Commands" items={["Open file","New project","Settings","Share"]} />
}

function Emblem({color,index=0}:{color:string;index?:number}){
  return <View aria-hidden pointerEvents="none" style={{width:24,height:24,alignItems:'center',justifyContent:'center'}}>
    {index===0&&<>
      <View style={{width:21,height:15,borderRadius:3,borderWidth:1.8,borderColor:color,marginTop:3}}/><View style={{width:10,height:4,borderTopLeftRadius:4,borderTopRightRadius:4,borderWidth:1.8,borderBottomWidth:0,borderColor:color,position:'absolute',top:3,left:1.5}}/>
    </>}
    {index===1&&<>
      <View style={{width:17,height:2,borderRadius:2,backgroundColor:color}}/>
            <View style={{width:2,height:17,borderRadius:2,backgroundColor:color,position:'absolute'}}/>
    </>}
    {index===2&&<>
      <View style={{gap:4}}>{[4,12,7].map((x,i)=><View key={i} style={{width:20,height:1.8,borderRadius:2,
            backgroundColor:color}}><View style={{width:5,height:5,borderRadius:3,backgroundColor:color,marginTop:-1.6,marginLeft:x}}/></View>)}</View>
    </>}
    {index>=3&&<>
      <View style={{width:20,height:2,borderRadius:2,backgroundColor:color,transform:[{rotate:'-45deg'}]}}/>
            <View style={{position:'absolute',top:5,right:5,borderColor:color,borderTopWidth:2,borderRightWidth:2,width:13,height:13}}/>
    </>}
  </View>
}
