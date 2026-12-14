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

// Category: Home
// https://riffui.com/components/tea-steeper/

import * as React from 'react'
import {AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View} from 'react-native'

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
    paper:dark?'#332920':'#f8ecdf',
    line:dark?'#3a3b41':'#e6e6ec',
    quiet:dark?'#ffffff19':'#ffffff',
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

function useResponse(motion:boolean,value:string|number|boolean) {
  
  const pulse=React.useRef(new Animated.Value(1)).current
  const previous=React.useRef(value)
  React.useEffect(()=>{
    const changed=previous.current!==value
    previous.current=value
    if(!motion||!changed){pulse.setValue(1);return}
    pulse.setValue(0)
    const anim=Animated.spring(pulse,{toValue:1,damping:16,mass:.78,stiffness:218,isInteraction:false,useNativeDriver:Platform.OS!=='web'})
    anim.start()
    return ()=>anim.stop()
  },[value,pulse,motion])
  return {
    opacity:pulse.interpolate({inputRange:[0,1],outputRange:[.34,1]}),
    transform:[{translateY:pulse.interpolate({inputRange:[0,1],outputRange:[-6,0]})},{scale:pulse.interpolate({inputRange:[0,1],outputRange:[.92,1]})}]
  }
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
      toValue:down?.86:1,stiffness:down?640:330,damping:down?32:14,mass:.65,
      overshootClamping:down,useNativeDriver:Platform.OS!=='web',isInteraction:false
    }).start()
  }
  return <Pressable role="button" accessibilityLabel={hint||label}
    aria-pressed={current}
    accessibilityState={{selected:Platform.OS==='web'?undefined:current,disabled}}
    disabled={disabled} onPress={onPress} onPressIn={()=>press(true)} onPressOut={()=>press(false)}
    style={({pressed})=>[s.action,compact?{width:44,minWidth:44}:{flex:1,minWidth:0},{
      borderRadius:9,backgroundColor:active?c.ink:c.quiet,
      opacity:disabled?.5:pressed?.76:1,outlineColor:c.ink
    }]}>
    <Animated.View style={[s.mid,{width:"100%",transform:[{scale:touch}]}]}>
    {children??<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.78}
      style={[s.actionText,{color:active?c.paper:c.ink}]}>{label}</Text>}
    </Animated.View>
  </Pressable>
}


export type TeaSteeperProps = Theme & {
  title: string
  duration: number
  caption: string
  onComplete?: ()=>void
}

export function TeaSteeper({title, duration, caption, onComplete, dark=false, accent='#ff5425', radius=14}: TeaSteeperProps) {
  const c=palette(dark,accent,useMotionAllowed())
  const length=Math.max(1,Math.min(86400,Math.floor(duration)||1))
  const [left,setLeft]=React.useState(length)
  const [end,setEnd]=React.useState<number|null>(null)
  const latest=React.useRef(onComplete)
  React.useEffect(()=>{latest.current=onComplete},[onComplete])
  React.useEffect(()=>{setEnd(null);setLeft(length)},[length])
  React.useEffect(()=>{
    if(end===null)return
    const handle=setInterval(()=>{
      const now=Math.max(0,Math.ceil((end-Date.now())/1000))
      setLeft(now)
      if(!now){clearInterval(handle);setEnd(null);latest.current?.()}
    },160)
    return ()=>clearInterval(handle)
  },[end])
  const toggle=()=>{
    if(end!==null){setEnd(null);return}
    const remaining=left||length
    setLeft(remaining)
    setEnd(Date.now()+remaining*1000)
  }
  const reset=()=>{setEnd(null);setLeft(length)}
  const amount=left/length
  const response=useResponse(c.motion,end!==null)
  const time=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
  return <View style={[s.shell,{backgroundColor:c.paper,borderColor:c.line,borderRadius:radius+5}]}>
    <View style={[s.header,{justifyContent:"space-between"}]}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.73} style={[s.title,{color:c.muted,textAlign:"left",fontSize:13,fontWeight:"600"}]}>
        {title}
      </Text>
      <Text numberOfLines={1} style={{color:c.muted,fontSize:11,fontWeight:"600",letterSpacing:.7}}>TEA</Text></View>
    <View style={[s.row]}>
      <Animated.View aria-hidden style={[s.mid,{width:76},response]}>
        <View style={[s.mid,{height:78,width:72}]}><View style={{height:66,width:53,borderTopWidth:2,borderWidth:3,borderColor:c.muted,borderBottomLeftRadius:14,borderBottomRightRadius:14,justifyContent:"flex-end",overflow:"hidden",padding:2}}><View style={{height:9+amount*45,borderRadius:7,backgroundColor:"#77ac49"}}/>{[0,1,2,3].map(i=><View key={i} style={{position:"absolute",left:0,top:11+i*12,width:i%2===1?10:16,height:2,backgroundColor:c.ink}}/>)}</View></View>
      </Animated.View>
      <View style={{flex:1,gap:4}}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.73} style={[s.value,{color:c.ink,textAlign:"left",fontSize:33,lineHeight:39}]}>
        {time}
      </Text><Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={.73} style={[s.note,{color:c.muted,textAlign:"left"}]}>
        {!left?caption:end!==null?"Running":left===length?"Ready":"Paused"}
      </Text></View>
    </View><View style={[s.row]}>
      <Action color={c} radius={radius} label={"Reset"} onPress={()=>reset()} />
      <Action color={c} radius={radius} label={end!==null?"Pause":left===length?"Start":!left?"Again":"Resume"} onPress={()=>toggle()} primary/>
    </View>
  </View>
}

export function Example(theme:Theme={}) {
  return <TeaSteeper {...theme}
    title="Tea infusion"
    duration={180}
    caption="Tea is ready"
  />
}

const s = StyleSheet.create({
  shell:{width:'100%',maxWidth:294,alignSelf:'center',borderWidth:0,padding:14,gap:12},
  header:{flexDirection:'row',alignItems:'center',gap:10},
  title:{fontSize:15,lineHeight:20,fontWeight:'700',letterSpacing:-.3,flexShrink:1},
  note:{fontSize:13,lineHeight:18,fontWeight:'500',flexShrink:1},
  value:{fontSize:27,lineHeight:32,fontWeight:'700',letterSpacing:-1,fontVariant:['tabular-nums']},
  row:{flexDirection:'row',alignItems:'center',gap:7},
  mid:{justifyContent:'center',alignItems:'center'},
  action:{justifyContent:'center',alignItems:'center',minHeight:44,paddingHorizontal:5},
  actionText:{fontSize:13,lineHeight:18,fontWeight:'600',maxWidth:'100%',textAlign:'center'},
})
