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

// Category: Media
// https://riffui.com/components/grid-overlay/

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
  return <Pressable role="button" accessibilityLabel={hint||label}
    aria-pressed={current}
    accessibilityState={{selected:Platform.OS==='web'?undefined:current,disabled}}
    disabled={disabled} onPress={onPress} onPressIn={()=>press(true)} onPressOut={()=>press(false)}
    style={({pressed})=>[s.action,compact?{width:44,minWidth:44}:{flex:1,minWidth:0},{
      borderRadius:Math.min(24,radius),backgroundColor:c.quiet,
      opacity:disabled?.5:pressed?.76:1,outlineColor:c.ink
    }]}>
    <Animated.View style={[s.mid,{width:"100%",transform:[{scale:touch}]}]}>
    {children??<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.78}
      style={[s.actionText,{color:active?c.onAccent:c.ink}]}>{label}</Text>}
    </Animated.View>
  </Pressable>
}


export type GridOverlayProps = Theme & {
  title: string
  items: readonly [string, string]
  details: readonly [string, string]
  value?: boolean
  onChange?: (value: boolean)=>void
}

export function GridOverlay({title, items, details, value, onChange, dark=false, accent='#ff5425', radius=14}: GridOverlayProps) {
  const c=palette(dark,accent,useMotionAllowed())
  const [local,setLocal]=React.useState<boolean>(false)
  const change=(next:boolean)=>{
    if(value===undefined)setLocal(next)
    onChange?.(next)
  }
  const active=value??local
  const index=active?1:0
  const response=useResponse(c.motion,active)
  const thumb=React.useRef(new Animated.Value(active?16:0)).current
  React.useEffect(()=>{
    const toValue=active?16:0
    if(!c.motion){thumb.setValue(toValue);return}
    const anim=Animated.spring(thumb,{toValue,damping:17,stiffness:260,mass:.7,useNativeDriver:Platform.OS!=='web'})
    anim.start()
    return ()=>anim.stop()
  },[thumb,active,c.motion])
  return <View style={[s.shell,{backgroundColor:"transparent",borderColor:"transparent",borderRadius:radius+5}]}>
    <View style={[s.header,{justifyContent:"space-between"}]}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.73} style={[s.title,{color:c.ink,textAlign:"left",fontSize:18,lineHeight:22,letterSpacing:-.6}]}>
        {title}
      </Text>
      </View>
    <Animated.View aria-hidden style={[s.mid,{width:"100%"},response]}>
        <View style={{height:83,aspectRatio:16/9,borderRadius:8,overflow:"hidden"}}><Artwork style={{width:"100%",height:"100%"}}/>{active&&[1,2].map(j=><React.Fragment key={j}><View style={{position:"absolute",height:"100%",borderLeftWidth:1,borderColor:"#fff9",left:j===1?"33.33%":"66.66%"}}/><View style={{position:"absolute",width:"100%",borderTopWidth:1,borderColor:"#fff9",top:j===1?"33.33%":"66.66%"}}/></React.Fragment>)}</View>
      </Animated.View><Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={.73} style={[s.note,{color:c.muted,textAlign:"center"}]}>
        {details[index]}
      </Text><View style={[s.row]}>
      <Action color={c} radius={radius} label={items[index]} onPress={()=>change(!active)} current={active}><View style={[s.row,{width:"100%",justifyContent:"space-between",paddingHorizontal:6}]}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.73} style={[s.note,{color:c.ink,textAlign:"left"}]}>
        {items[index]}
      </Text><View style={{width:36,height:20,borderRadius:10,backgroundColor:active?c.accent:c.muted,padding:3,alignItems:"flex-start"}}><Animated.View style={{width:14,height:14,borderRadius:7,backgroundColor:active?c.onAccent:"#fff",transform:[{translateX:thumb}]}}/></View></View></Action>
    </View>
  </View>
}

export function Example(theme:Theme={}) {
  return <GridOverlay {...theme}
    title="Composition grid"
    items={["Show guides", "Hide guides"]}
    details={["Free crop", "Frame guides"]}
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
