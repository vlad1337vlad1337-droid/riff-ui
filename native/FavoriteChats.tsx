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

// Category: Social
// https://riffui.com/components/favorite-chats/

import * as React from 'react'
import {type ViewStyle, AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View} from 'react-native'

// A native contour pattern keeps this demo self-contained without photos.
function Artwork({ variant = 0, style }: { variant?: number; style: ViewStyle }) {
  const tones = ['#ff6c38', '#8e9cff', '#46dabb']
  return (
    <View aria-hidden pointerEvents="none" style={[{
      backgroundColor: '#17171d', justifyContent: 'center', alignItems: 'center', overflow: 'hidden',
    }, style]}>
      {Array.from({ length: 10 }, (_, i) => (
        <View key={i} style={{
          position: 'absolute', width: '52%', height: '92%', borderRadius: 999,
          borderWidth: 1.1, borderColor: tones[variant % tones.length], opacity: 1 - i * .055,
          transform: [{ rotate: (i * 13 + variant * 47 - 35) + 'deg' }, { skewX: '-24deg' }],
        }} />
      ))}
    </View>
  )
}

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette(dark:boolean, color:string, motion:boolean) {
  const accent=/^#[0-9a-f]{6}$/i.test(color)?color:'#ff5425'
  const [r,g,b]=[1,3,5].map(i=>{
    const v=parseInt(accent.slice(i,i+2),16)/255
    return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
  })
  const luminance=.2126*r+.7152*g+.0722*b
  const ink=dark?'#f8f8fb':'#17171b'
  return {
    accent, ink, motion,
    muted:dark?'#b9bac3':'#55555f',
    paper:dark?'#151516':'#f9f9fa',
    line:dark?'#3a3b41':'#e6e6ec',
    quiet:dark?'#323237':'#f1f1f4',
    mark: (dark?luminance<.182:luminance>.295)?ink:accent,
    onAccent:luminance>.179?'#000000':'#ffffff'
  }
}
function useMotionAllowed() {
  const [allowed, setAllowed] = React.useState(false)
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener(event: 'change', handler: () => void): void
        removeEventListener(event: 'change', handler: () => void): void
      }
      const browser = globalThis as { matchMedia?: (query: string) => Media }
      const media = browser.matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setAllowed(!media.matches)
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
    let live = true
    const update = (reduced: boolean) => { if (live) setAllowed(!reduced) }
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    return () => { live = false; sub.remove() }
  }, [])
  return allowed
}

function SortRow({position,motion,children}:{position:number;motion:boolean;children:React.ReactNode}){
  const offset=React.useRef(new Animated.Value(0)).current
  const previous=React.useRef(position)
  React.useLayoutEffect(()=>{
    const delta=previous.current-position
    previous.current=position
    if(!motion||!delta){offset.setValue(0);return}
    offset.setValue(delta*50)
    const tween=Animated.spring(offset,{toValue:0,stiffness:300,damping:23,mass:.78,useNativeDriver:Platform.OS!=='web'})
    tween.start()
    return ()=>tween.stop()
  },[offset,position,motion])
  return <Animated.View style={[s.row,{minHeight:44,gap:5,transform:[{translateY:offset}]}]}>
    {children}
  </Animated.View>
}
type Paint = ReturnType<typeof palette>
type ActionProps = {
  color: Paint
  label:string
  hint?:string
  current?:boolean
  primary?:boolean
  disabled?:boolean
  onPress:()=>void
  radius:number
  compact?:boolean
  children?:React.ReactNode
}

function MoveMark({up,color}:{up:boolean;color:string}){
  return <View aria-hidden style={{width:18,height:18,alignItems:'center',justifyContent:'center',transform:[{rotate:up?'0deg':'180deg'}]}}>
    <View style={{width:2,height:15,borderRadius:1,backgroundColor:color}}/>
    <View style={{position:'absolute',top:3.5,width:10,height:10,borderColor:color,borderTopWidth:2,borderRightWidth:2,borderTopRightRadius:2,transform:[{rotate:'-45deg'}]}}/>
  </View>
}

function Action({color:c,label,hint,current,primary,disabled,onPress,radius,compact,children}:ActionProps){
  const active=current||primary
  const touch=React.useRef(new Animated.Value(1)).current
  React.useEffect(()=>{
    if(!c.motion)touch.setValue(1)
    return ()=>touch.stopAnimation()
  },[touch,c.motion])
  const press=(down:boolean)=>{
    if(!c.motion)return
    Animated.spring(touch,{
      toValue:down?.93:1,stiffness:down?640:330,damping:down?32:14,mass:.65,
      overshootClamping:down,useNativeDriver:Platform.OS!=='web',isInteraction:false
    }).start()
  }
  return <Pressable role="button" accessibilityLabel={hint||label}
    aria-pressed={current}
    accessibilityState={{selected:Platform.OS==='web'?undefined:current,disabled}}
    disabled={disabled} onPress={onPress} onPressIn={()=>press(true)} onPressOut={()=>press(false)}
    style={({pressed})=>[s.action,compact?{width:44,minWidth:44}:{flex:1,minWidth:0},{
      borderRadius:compact?22:radius,backgroundColor:compact?c.ink:"transparent",borderWidth:compact?1:0,borderColor:compact?c.line:"transparent",
      opacity:disabled?.5:pressed?.76:1,outlineColor:c.ink
    }]}>
    <Animated.View style={[s.mid,{width:"100%",transform:[{scale:touch}]}]}>
    {children??(compact&&(label==='↑'||label==='↓')?<MoveMark up={label==='↑'} color={compact?c.paper:c.muted}/>:<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.78}
      style={[s.actionText,{fontSize:compact?19:13,fontWeight:compact?"500":"600",color:compact?c.paper:c.muted}]}>{label}</Text>)}
    </Animated.View>
  </Pressable>
}


export type FavoriteChatsProps = Theme & {
  title: string
  items: readonly [string, string, string]
  details: readonly [string, string, string]
  onChange?: (order: readonly number[])=>void
}

export function FavoriteChats({title, items, details, onChange, dark=false, accent='#ff5425', radius=14}: FavoriteChatsProps) {
  const c=palette(dark,accent,useMotionAllowed())
  const [order,setOrder]=React.useState([0,1,2])
  const update=(next:number[])=>{setOrder(next);onChange?.(next)}
  const move=(at:number,to:number)=>{
    const next=order.slice()
    next.splice(to,0,next.splice(at,1)[0])
    update(next)
  }
  return <View style={[s.shell,{backgroundColor:"transparent",borderColor:"transparent",borderRadius:radius+5}]}>
    <View style={[s.header,{justifyContent:"space-between"}]}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.73} style={[s.title,{color:c.ink,textAlign:"left"}]}>
        {title}
      </Text>
      </View>
    <View style={{gap:6}}>{order.map((id,i)=><SortRow key={id} position={i} motion={c.motion}><Artwork variant={id} style={{width:27,height:27,borderRadius:14}}/><View style={{flex:1}}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.73} style={[s.note,{color:c.ink,fontWeight:"600",textAlign:"left"}]}>
        {items[id]}
      </Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.73} style={[s.note,{color:c.muted,textAlign:"left"}]}>
        {details[id]}
      </Text></View><Action color={c} radius={radius} label={"↑"} onPress={()=>move(i,i-1)} compact disabled={i===0} hint={"Move "+items[id]+" up"}/><Action color={c} radius={radius} label={"↓"} onPress={()=>move(i,i+1)} compact disabled={i===order.length-1} hint={"Move "+items[id]+" down"}/></SortRow>)}</View>
  </View>
}

export function Example(theme:Theme={}) {
  return <FavoriteChats {...theme}
    title="Chat shortcuts"
    items={["Kai", "Mina", "Sol"]}
    details={["Music", "Lunch", "Studio"]}
  />
}

const s = StyleSheet.create({
  shell:{width:'100%',maxWidth:294,alignSelf:'center',borderWidth:0,padding:6,gap:13},
  header:{flexDirection:'row',alignItems:'center',gap:10},
  title:{fontSize:15,lineHeight:20,fontWeight:'700',letterSpacing:-.3,flexShrink:1},
  note:{fontSize:13,lineHeight:18,fontWeight:'500',flexShrink:1},
  value:{fontSize:27,lineHeight:32,fontWeight:'700',letterSpacing:-1,fontVariant:['tabular-nums']},
  row:{flexDirection:'row',alignItems:'center',gap:7},
  mid:{justifyContent:'center',alignItems:'center'},
  action:{justifyContent:'center',alignItems:'center',minHeight:44,paddingHorizontal:5},
  actionText:{fontSize:13,lineHeight:18,fontWeight:'600',maxWidth:'100%',textAlign:'center'},
})
