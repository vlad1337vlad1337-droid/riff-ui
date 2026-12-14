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

// Category: Travel
// https://riffui.com/components/rail-fare/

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
    paper:dark?'#232326':'#ffffff',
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
      borderRadius:Math.min(24,radius),backgroundColor:active?c.accent:c.quiet,
      opacity:disabled?.5:pressed?.76:1,outlineColor:c.ink
    }]}>
    <Animated.View style={[s.mid,{width:"100%",transform:[{scale:touch}]}]}>
    {children??<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.78}
      style={[s.actionText,{color:active?c.onAccent:c.ink}]}>{label}</Text>}
    </Animated.View>
  </Pressable>
}


export type RailFareProps = Theme & {
  title: string
  items: readonly [string, string, string]
  options: readonly [string, string]
  onChange?: (value: readonly [number,number])=>void
}

export function RailFare({title, items, options, onChange, dark=false, accent='#ff5425', radius=14}: RailFareProps) {
  const c=palette(dark,accent,useMotionAllowed())
  const [x,setX]=React.useState(0)
  const [y,setY]=React.useState(1)
  const commit=(a:number,b:number)=>{setX(a);setY(b);onChange?.([a,b])}
  const amount=(x+y+1)/6
  const response=useResponse(c.motion,x*10+y)
  const result="€"+Math.round([18,30,65][x]*[1,1.8][y])+" · "+items[x]
  return <View style={[s.shell,{backgroundColor:c.paper,borderColor:c.line,borderRadius:radius+5}]}>
    <View style={[s.header,{justifyContent:"space-between"}]}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.73} style={[s.title,{color:c.ink,textAlign:"left"}]}>
        {title}
      </Text>
      </View>
    <Animated.View aria-hidden style={[s.mid,{width:"100%"},response]}>
        <OrbitTrail c={c} progress={amount}/>
    </Animated.View><Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={.73} style={[s.note,{color:c.muted,textAlign:"center"}]}>
        {result}
      </Text><View style={[s.row]}>
      {items.map((label,i)=><Action key={i} label={label} current={x===i} radius={radius} color={c} onPress={()=>commit(i,y)}/>)}
    </View><View style={[s.row]}>
      {options.map((label,i)=><Action key={i} label={label} current={y===i} radius={radius} color={c} onPress={()=>commit(x,i)}/>)}
    </View>
  </View>
}

export function Example(theme:Theme={}) {
  return <RailFare {...theme}
    title="Rail ticket"
    items={["City", "Lakes", "Alps"]}
    options={["One way", "Return"]}
  />
}

const s = StyleSheet.create({
  shell:{width:'100%',maxWidth:294,alignSelf:'center',borderWidth:1,padding:14,gap:12},
  header:{flexDirection:'row',alignItems:'center',gap:10},
  title:{fontSize:15,lineHeight:20,fontWeight:'700',letterSpacing:-.3,flexShrink:1},
  note:{fontSize:13,lineHeight:18,fontWeight:'500',flexShrink:1},
  value:{fontSize:27,lineHeight:32,fontWeight:'700',letterSpacing:-1,fontVariant:['tabular-nums']},
  row:{flexDirection:'row',alignItems:'center',gap:7},
  mid:{justifyContent:'center',alignItems:'center'},
  action:{justifyContent:'center',alignItems:'center',minHeight:44,paddingHorizontal:5},
  actionText:{fontSize:13,lineHeight:18,fontWeight:'600',maxWidth:'100%',textAlign:'center'},
})

// Normalized horizontal coordinates keep the curves and marker aligned at any width.
function OrbitTrail({c,progress:p}:{c:Paint;progress:number}){
  const [width,measure]=React.useState(248)
  const height=48, color=c.paper, weight=1.7
  const y=(x:number,i:number)=>10+5.5*i+6*Math.cos(x*7+i*.24+2*p)
  const rows=6
  const web=Platform.OS==='web'
  const stepCount=web?60:17
  const ink=Array.from({length:rows},(_,i)=>{
    if(web){
      const d=Array.from({length:stepCount+1},(_,j)=>{
        const x=j/stepCount
        return (j?'L':'M')+(x*260).toFixed(2)+' '+y(x,i).toFixed(2)
      }).join('')
      return React.createElement('path',{key:i,d,stroke:color,strokeWidth:weight,fill:'none'})
    }
    const length=width/stepCount
    return Array.from({length:stepCount},(_,j)=>{
      const start=y(j/stepCount,i),end=y((j+1)/stepCount,i)
      const w=Math.hypot(length,end-start)+weight*.85
      return <View key={j} style={{position:'absolute',height:weight,width:w,borderRadius:weight/2,
        top:(start+end-weight)/2,left:(j+.5)*length-w/2,backgroundColor:color,
        transform:[{rotate:Math.atan2(end-start,length)+'rad'}]}}/>
    })
  })
  const at=.1+.8*p
  return <View aria-hidden pointerEvents="none" style={{width:'100%',height,borderRadius:12,
    overflow:'hidden',backgroundColor:c.ink}} onLayout={web?undefined:e=>measure(e.nativeEvent.layout.width)}>
    {web?React.createElement('svg',{'aria-hidden':true,width:'100%',height,preserveAspectRatio:'none',
      viewBox:'0 0 260 '+height},ink):ink}
    <View style={{position:'absolute',width:15,height:15,borderRadius:8,borderWidth:3,borderColor:c.paper,
      backgroundColor:c.accent,top:y(at,2)-7.5,left:(at*100+'%') as `${number}%`,marginLeft:-7.5}}/>
  </View>
}
