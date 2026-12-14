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

// Category: Display
// https://riffui.com/components/holo-card/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import type { GestureResponderEvent, PointerEvent } from 'react-native'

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
      const update = () => setReduced(media.matches)
      update()
      // Defer OS preference changes so a page with many mounted previews can update safely.
      let timer: ReturnType<typeof setTimeout> | undefined
      const changed = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = setTimeout(update, 0)
      }
      media.addEventListener?.('change', changed)
      return () => { if (timer !== undefined) clearTimeout(timer); media.removeEventListener?.('change', changed) }
    }
    let active = true
    const handle = (value: boolean) => { if (active) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', handle)
    AccessibilityInfo.isReduceMotionEnabled().then(handle, () => handle(true))
    return () => { active = false; sub.remove() }
  }, [])
  return reduced
}

export type HoloCardProps = Theme & {
  title: string
  subtitle: string
  serial: string
  finish: number
  onChange: (finish: number) => void
}

const finishes = [
  ['#c5c6e8','#94acfe','#befffd','#fcffca','#ffc7a8','#ffabba','#ddaffc','#fffefd','#9f9cb5','#d8e9f4','#c5c6e8'],
  ['#6494e7','#86faff','#b5fee3','#dcfffe','#7ed7f3','#6b7cd2','#92aeff','#ebffff','#4877b2','#98fff1','#6494e7'],
  ['#e8945e','#f9af7e','#ffe7ba','#fff7db','#ffbc71','#f68e67','#e67569','#fffdda','#ad6155','#ffdda4','#e8945e'],
]
const names = ['Spectrum', 'Glacier', 'Amber']
const web = Platform.OS === 'web'
const nativeDriver = !web

// The light moves inside the record. The card and its press target stay still.
function RecordFoil({finish, light, dark}: {
  finish: number
  light: Animated.Value
  dark: boolean
}) {
  const stop = finishes[finish]
  const [mix] = useState(() => new Animated.Value(1))
  const last = useRef(finish)
  const [prior, setPrior] = useState(finish)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (last.current === finish || reduced) {
      last.current = finish
      mix.setValue(1)
      return
    }
    setPrior(last.current)
    last.current = finish
    mix.setValue(0)
    const anim = Animated.timing(mix,{toValue:1,duration:280,easing:Easing.out(Easing.cubic),useNativeDriver:nativeDriver})
    anim.start()
    return () => anim.stop()
  },[finish,mix,reduced])
  const rotation = light.interpolate({inputRange:[-1,1],outputRange:['-36deg','36deg']})
  const ray = (colors:string[]) => 'conic-gradient(from 25deg,'+colors.concat(colors.slice(1)).join(',')+')'
  const center=dark?'#131316':'#fbfaf7'
  return <View style={[styles.record, {backgroundColor:stop[1]},web && {boxShadow:'-3px 4px 12px #08080d42,0 1px 3px #0005'} as object]}>
    <Animated.View style={[StyleSheet.absoluteFill,{transform:[{rotate:rotation}]}]}>
      {web ? <>
        <View style={[StyleSheet.absoluteFill,{backgroundImage:ray(finishes[prior])} as object]} />
        <Animated.View style={[StyleSheet.absoluteFill,{backgroundImage:ray(stop),opacity:mix} as any]} />
        <View style={[StyleSheet.absoluteFill,{backgroundImage:
          'repeating-conic-gradient(from 8deg, #fff4 0deg, #fff0 6deg, #0c0b361c 18deg, #100e2f40 39deg, #ffffffab 57deg, #fff0 60deg),'+
          'repeating-radial-gradient(circle,#fff6 0px, #fff0 .5px, #2a175b35 1.15px, transparent 1.9px)'} as object]}/>
      </> : <>
        {Array.from({length:96},(_,i)=>{
          const z=(i%48)/4.8, a=Math.floor(z), b=a+1
          const color='#'+[1,3,5].map(k=>{
            const from=parseInt(stop[a].slice(k,k+2),16),to=parseInt(stop[b].slice(k,k+2),16)
            return Math.round(from+(to-from)*(z-a)).toString(16).padStart(2,'0')
          }).join('')
          return <View key={i} style={[StyleSheet.absoluteFill,{alignItems:'center',transform:[{rotate:i*3.75+'deg'}]}]}>
            <View style={{width:0,height:0,borderLeftWidth:4.7,borderRightWidth:4.7,borderTopWidth:120,borderColor:'transparent',borderTopColor:color,position:'absolute',bottom:'50%'}}/>
          </View>
        })}
      </>}
    </Animated.View>
    {(web?[.98,.93,.91,.72,.69,.52,.45,.4]:Array.from({length:22},(_,i)=>.98-i*.028)).map((k,i)=>
      <View key={i} style={[styles.ring,{width:(k*100+'%') as `${number}%`,borderColor:i%2?'#ffffff85':'#44386938'}]}/>)}
    <View style={[styles.center,{backgroundColor:center}]}>
      <View style={[styles.hole,{borderColor:dark?'#66666b':'#aaaab4',backgroundColor:dark?'#2b2c31':'#dbdbde'}]}/>
    </View>
  </View>
}

export function HoloCard({title,subtitle,serial,finish,onChange,accent='#ff5425',dark=false,radius=14}: HoloCardProps) {
  const ix=Math.max(0,Math.min(2,Math.floor(finish)))||0
  const reduced=useReducedMotion()
  const light=useRef(new Animated.Value(0)).current
  const start=useRef<number|null>(null)
  const dragged=useRef(false)
  const width=useRef(300)
  useEffect(()=>{
    if(reduced)light.setValue(0)
    return ()=>light.stopAnimation()
  },[reduced,light])
  function move(x:number,y:number) {
    if(!Number.isFinite(x+y))return
    if(start.current!==null && Math.abs(start.current-x)>6)dragged.current=true
    reflect(Math.min(1,Math.max(-1,(x+y*.52)/width.current*1.6-1)))
  }
  function reflect(value:number){
    if(reduced)return
    Animated.spring(light,{toValue:value,damping:26,stiffness:196,mass:.78,useNativeDriver:nativeDriver}).start()
  }
  const pointer=web ? {
    onPointerMove:(event:PointerEvent)=>{
      const el=event.currentTarget as unknown as {getBoundingClientRect:()=>{left:number;top:number}}
      const rect=el.getBoundingClientRect()
      move(event.nativeEvent.clientX-rect.left,event.nativeEvent.clientY-rect.top)
    },
    onPointerLeave:()=>reflect(0),
  } : {
    onTouchMove:(event:GestureResponderEvent)=>move(event.nativeEvent.locationX,event.nativeEvent.locationY),
  }
  const ink=dark?'#fbfaf8':'#1f2025'
  const paper=web ? {backgroundImage:dark?
    'linear-gradient(124deg,#35353b 0%,#1c1c20 42%,#0f0f15 90%)':
    'linear-gradient(124deg,#f9f9fb 6%,#e0e1e6 50%,#f2f2f9 89%)',
    boxShadow:'inset 0 1px 0 #ffffff35,0 8px 18px '+(dark?'#0003':'#28264014')} as object:{}
  return <Pressable role="button" {...pointer}
    accessibilityLabel={web?undefined:[title,subtitle,serial,names[ix]].filter(Boolean).join(', ')}
    accessibilityHint="Change foil finish"
    onLayout={e=>{width.current=e.nativeEvent.layout.width||300}}
    onPressIn={e=>{dragged.current=false;start.current=e.nativeEvent.locationX;move(e.nativeEvent.locationX,e.nativeEvent.locationY)}}
    onPressOut={()=>{start.current=null;reflect(0)}}
    onPress={e=>{
      if(!dragged.current || (e.nativeEvent as {detail?:number}).detail===0)onChange((ix+1)%3)
      dragged.current=false
    }}
    style={[styles.card,paper,{backgroundColor:dark?'#202025':'#efeff2',borderColor:dark?'#ffffff21':'#12122417',borderRadius:radius+5,outlineColor:ink}]}>
    <View pointerEvents="none" style={styles.inset}>
      {web&&<Text role="status" style={{position:'absolute',width:1,height:1,overflow:'hidden',opacity:0}}>{names[ix]}</Text>}
      <RecordFoil finish={ix} dark={dark} light={light}/>
      <View style={styles.id}>
        <View style={styles.lockup}>
          <View style={styles.mark} aria-hidden>{[14,20,14].map((h,i)=>
            <View key={i} style={{width:5,height:h,marginTop:i===0?6:0,borderRadius:4,backgroundColor:accent}}/>)}</View>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.brand,{color:ink}]}>{title}</Text>
        </View>
        <View style={{gap:6}}>
          <Text numberOfLines={2} style={[styles.title,{color:ink}]}>{subtitle}</Text>
          <Text numberOfLines={1} style={[styles.serial,{color:dark?'#c3c4cf':'#51525a'}]}>{serial}</Text>
        </View>
      </View>
    </View>
  </Pressable>
}

const styles=StyleSheet.create({
  card:{width:'100%',maxWidth:324,aspectRatio:1.64,minHeight:158,alignSelf:'center',borderWidth:1,overflow:'hidden'},
  inset:{flex:1,justifyContent:'center'},
  id:{flex:1,width:'52%',justifyContent:'space-between',padding:18,paddingRight:1,gap:12},
  lockup:{flexDirection:'row',alignItems:'center',gap:8},
  mark:{height:20,flexDirection:'row',gap:2,transform:[{skewX:'-19deg'}]},
  brand:{fontSize:18,letterSpacing:-.85,fontWeight:'700',flexShrink:1},
  title:{fontSize:15,fontWeight:'600',letterSpacing:-.38},
  serial:{fontSize:11,fontWeight:'500',letterSpacing:1.4,fontVariant:['tabular-nums']},
  record:{position:'absolute',left:'52%',width:'56%',aspectRatio:1,alignItems:'center',justifyContent:'center',borderRadius:500,overflow:'hidden',borderWidth:1,borderColor:'#ffffffaa'},
  ring:{position:'absolute',borderRadius:500,borderWidth:1,aspectRatio:1},
  center:{width:'31%',aspectRatio:1,borderRadius:80,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:'#ffffffa1'},
  hole:{width:'25%',aspectRatio:1,borderWidth:1,borderRadius:50}
})

export function Example(theme: Theme = {}) {
  const [finish, setFinish] = useState(0)
  return <HoloCard {...theme} title="Riff Club" subtitle="Studio pass" serial="N° 042"
    finish={finish} onChange={setFinish}/>
}
