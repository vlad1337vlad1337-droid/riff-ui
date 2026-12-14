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
// https://riffui.com/components/tide-forecast/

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
    transform:[{translateY:pulse.interpolate({inputRange:[0,1],outputRange:[9,0]})},{scale:pulse.interpolate({inputRange:[0,1],outputRange:[.89,1]})}]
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
  return <Pressable role="button" accessibilityLabel={Platform.OS==='web'&&children?undefined:hint||label}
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


export type TideForecastProps = Theme & {
  title: string
  items: readonly [string, string, string]
  details: readonly [string, string, string]
  value?: number
  onChange?: (value: number)=>void
}

export function TideForecast({title, items, details, value, onChange, dark=false, accent='#ff5425', radius=14}: TideForecastProps) {
  const c=palette(dark,accent,useMotionAllowed())
  const [local,setLocal]=React.useState<number>(1)
  const change=(next:number)=>{
    if(value===undefined)setLocal(next)
    onChange?.(next)
  }
  const index=Math.max(0,Math.min(items.length-1,Math.floor(value??local)||0))
  const amount=index/(items.length-1)
  const response=useResponse(c.motion,index)
  return <View style={[s.shell,{backgroundColor:c.paper,borderColor:c.line,borderRadius:radius+5}]}>
    <View style={[s.header,{justifyContent:"space-between"}]}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.73} style={[s.title,{color:c.ink,textAlign:"left",fontSize:18,lineHeight:22,letterSpacing:-.6}]}>
        {title}
      </Text>
      </View>
    <Animated.View aria-hidden style={[s.mid,{width:"100%"},response]}>
        <OrbitTrail c={c} progress={amount}/>
    </Animated.View><View style={[s.row]}>
      {items.map((item,i)=>(<Action color={c} radius={radius} label={item} onPress={()=>change(i)} key={i} current={index===i} hint={item+", "+details[i]}><View style={[s.mid,{width:"100%",paddingVertical:6,gap:2}]}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.73} style={[s.title,{color:index===i?c.onAccent:c.ink,textAlign:"center"}]}>
        {item}
      </Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.73} style={[s.note,{color:index===i?c.onAccent:c.muted,textAlign:"center"}]}>
        {details[i]}
      </Text></View></Action>))}
    </View>
  </View>
}

export function Example(theme:Theme={}) {
  return <TideForecast {...theme}
    title="Beach conditions"
    items={["08:00", "12:00", "16:00"]}
    details={["0.4 m", "1.1 m", "1.9 m"]}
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
  const height=70, color='#0d2848', weight=1.9
  const y=(x:number,i:number)=>39-20*p+3.9*i+(6+p*8)*Math.sin(7*x+i*.13-3*p)+2*Math.cos(x*16)
  const rows=14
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
  return <View aria-hidden pointerEvents="none" style={{width:'100%',height,borderRadius:12,
    overflow:'hidden',backgroundColor:'#bbdcff'}} onLayout={web?undefined:e=>measure(e.nativeEvent.layout.width)}>
    <View style={{position:'absolute',width:22,height:22,borderRadius:22/2,backgroundColor:'#ff632e',
      left:((.17+.65*p)*100+'%') as `${number}%`,marginLeft:-22/2,top:5+Math.abs(.5-p)*12}}/>
    {web?React.createElement('svg',{'aria-hidden':true,width:'100%',height,preserveAspectRatio:'none',
      viewBox:'0 0 260 '+height},ink):ink}
    
  </View>
}
