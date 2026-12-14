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
// https://riffui.com/components/table-setting/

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

// Fixed-size strokes stay centred across fonts and text scaling.
function StepMark({plus,color}:{plus:boolean;color:string}){
  const stroke={backgroundColor:color,borderRadius:2}
  return <View accessibilityElementsHidden aria-hidden style={{width:18,height:18,justifyContent:'center',alignItems:'center'}}>
    <View style={[stroke,{width:16,height:2}]}/>
    {plus&&<View style={[stroke,{position:'absolute',height:16,width:2}]}/>}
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
      borderRadius:compact?22:radius,backgroundColor:compact?c.quiet:"transparent",borderWidth:compact?1:0,borderColor:compact?c.line:"transparent",
      opacity:disabled?.5:pressed?.76:1,outlineColor:c.ink
    }]}>
    <Animated.View style={[s.mid,{width:"100%",transform:[{scale:touch}]}]}>
    {children??(compact&&(label==='+'||label==='−')?<StepMark plus={label==='+'} color={compact?c.ink:c.muted}/>:<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.78}
      style={[s.actionText,{fontSize:compact?19:13,fontWeight:compact?"500":"600",color:compact?c.ink:c.muted}]}>{label}</Text>)}
    </Animated.View>
  </Pressable>
}


export type TableSettingProps = Theme & {
  title: string
  initialValue: number
  value?: number
  onChange?: (value: number)=>void
}

export function TableSetting({title, initialValue, value, onChange, dark=false, accent='#ff5425', radius=14}: TableSettingProps) {
  const c=palette(dark,accent,useMotionAllowed())
  const [local,setLocal]=React.useState<number>(initialValue)
  const change=(next:number)=>{
    if(value===undefined)setLocal(next)
    onChange?.(next)
  }
  React.useEffect(()=>setLocal(initialValue),[initialValue])
  const clamp=(v:number)=>Math.max(1,Math.min(12,Number.isFinite(v)?v:5))
  const n=clamp(value??local)
  const response=useResponse(c.motion,n)
  const result=n+(n===1?" person":" people")
  const description=(3*n)+" pieces of cutlery"
  return <View style={[s.shell,{backgroundColor:c.paper,borderColor:c.line,borderRadius:radius+5}]}>
    <View style={[s.header,{justifyContent:"space-between"}]}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.73} style={[s.title,{color:c.muted,textAlign:"left",fontSize:13,fontWeight:"600"}]}>
        {title}
      </Text>
      </View>
    <View style={[s.row]}>
      <View style={{flex:1,gap:4}}><Animated.Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={.73} style={[response,s.value,{color:c.ink,fontSize:String(result).length>=8?18:28,textAlign:"left"}]}>
        {result}
      </Animated.Text><Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={.73} style={[s.note,{color:c.muted,textAlign:"left"}]}>
        {description}
      </Text></View>
      <Animated.View aria-hidden style={[s.mid,{width:76},response]}>
        <View style={[s.mid,{width:72,height:72,backgroundColor:'transparent',borderRadius:16,overflow:'hidden'}]}>
          {[43,36,29,22,15,8].map((size,i)=><View key={i} style={{position:'absolute',width:size,height:size,
            borderWidth:1.55,borderRadius:24,borderColor:c.mark,transform:[{translateY:i*.42}]}}/>)}
          <View style={{position:'absolute',left:1,top:16,width:10,alignItems:'center'}}>
            <View style={{flexDirection:'row',gap:2}}>{[0,1,2].map(i=><View key={i} style={{width:2,height:13,borderRadius:2,backgroundColor:c.ink}}/>)}</View>
            <View style={{width:10,height:5,borderRadius:3,marginTop:-2,backgroundColor:c.ink}}/>
            <View style={{height:25,width:3,borderRadius:3,backgroundColor:c.ink}}/>
          </View>
          <View style={{position:'absolute',right:1,top:16,alignItems:'center'}}>
            <View style={{height:18,width:10,borderRadius:6,backgroundColor:c.ink}}/>
            <View style={{height:23,width:3,borderRadius:3,backgroundColor:c.ink}}/>
          </View>
        </View>
    </Animated.View>
    </View><View style={[s.row]}>
      <Action color={c} radius={radius} label={"−"} onPress={()=>change(clamp(n-1))} compact disabled={n<=1} hint={"Decrease "+title}/>
      <Action color={c} radius={radius} label={"Reset"} onPress={()=>change(clamp(initialValue))} />
      <Action color={c} radius={radius} label={"+"} onPress={()=>change(clamp(n+1))} compact disabled={n>=12} hint={"Increase "+title}/>
    </View>
  </View>
}

export function Example(theme:Theme={}) {
  return <TableSetting {...theme}
    title="Dinner guests"
    initialValue={5}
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
