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
// https://riffui.com/components/account-picker/

import { useRef, useState, useEffect } from 'react'
import { Image, AccessibilityInfo, Animated, Platform, View, Pressable, Text } from 'react-native'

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

export type AccountPickerProps = Theme & {
  photos?: readonly string[]
  title: string
  items: readonly string[]
  addresses?: readonly string[]
  value?: number
  onChange?: (next: number) => void
}

export function AccountPicker({
  photos = [], title, items, addresses = [], value, onChange,
  dark = false, accent = '#ff5425', radius = 14,
}: AccountPickerProps) {
  const reduced = useReducedMotion()
  const ink = dark ? '#fbfaf9' : '#18181d'
  const muted = dark ? '#c1c1c8' : '#54545f'
  const line = dark ? '#3d3d44' : '#e5e5ea'
  const well = dark ? '#323237' : '#f3f3f5'
  const base = dark ? '#1d1d23' : '#ffffff'
  const bold = foreground(accent)
  const [local, setLocal] = useState(0)
  const selected = value ?? local
  const enter = useShift(selected, reduced)

  return (
    <View style={{width:'100%',maxWidth:312,alignSelf:'center',padding:9,backgroundColor:base,borderRadius:radius+9,borderColor:line,borderWidth:1}}>
      <Text style={{color:ink,fontSize:16,fontWeight:'700',letterSpacing:-.35,margin:8,marginBottom:11}}>{title}</Text>
      {items.map((name,i)=>{
        const active = selected === i
        const address = addresses[i]
        return <Pressable key={i} role="button" aria-pressed={active}
          accessibilityLabel={Platform.OS==='web'?undefined:[name,address].filter(Boolean).join(', ')}
          onPress={()=>{if(value===undefined)setLocal(i);onChange?.(i)}}
          style={({pressed})=>({
            flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:7,paddingVertical:9,
            backgroundColor:active||pressed?well:'transparent',opacity:pressed?.78:1,
            borderRadius:radius,minHeight:56
          })}>
          <Portrait uri={photos[i]} size={36}/>
          <View style={{flex:1,minWidth:0,gap:2}}>
            <Text numberOfLines={1} style={{color:ink,fontSize:14,fontWeight:'600',letterSpacing:-.3}}>{name}</Text>
            {address ? <Text numberOfLines={1} ellipsizeMode="middle" style={{color:muted,fontSize:12}}>{address}</Text> : null}
          </View>
          <Animated.View aria-hidden style={{opacity:active?1:0,width:21,height:21,borderRadius:12,backgroundColor:accent,
            alignItems:'center',justifyContent:'center',transform:[{scale:enter.interpolate({inputRange:[0,1],outputRange:[1,.5]})}]}}>
            <View style={{width:6,height:10,borderRightWidth:2,borderBottomWidth:2,borderColor:bold,marginBottom:2,transform:[{rotate:'42deg'}]}}/>
          </Animated.View>
        </Pressable>
      })}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <AccountPicker {...theme} photos={previewPhotos} title="Choose account"
    items={["Anna Cole","Alex Lee","Noah Bell"]}
    addresses={["anna@example.io","alex@example.io","noah@example.io"]} />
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
