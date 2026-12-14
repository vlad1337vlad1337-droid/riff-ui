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

// Category: Commerce
// https://riffui.com/components/add-to-bag/

import * as React from 'react'
import { useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.218 : 0.27
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

// Opt in only after checking the platform preference. Safe for server rendering.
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


// Only animate the detail that changed. Keep hit targets fixed.
function useChange(value: number) {
  const allowed = useMotionAllowed()
  const previous = React.useRef(value)
  const [ease] = useState(() => new Animated.Value(1))
  React.useEffect(() => {
    const changed = previous.current !== value
    previous.current = value
    if (!changed || !allowed) { ease.setValue(1); return }
    ease.setValue(0)
    const tween = Animated.timing(ease, {
      toValue: 1, duration: 300, easing: Easing.bezier(.16,1,.3,1),
      useNativeDriver: Platform.OS !== 'web'
    })
    tween.start()
    return () => tween.stop()
  }, [value, allowed, ease])
  return {
    opacity: ease.interpolate({inputRange: [0, 1], outputRange: [.48, 1]}),
    transform: [{translateY: ease.interpolate({inputRange: [0, 1], outputRange: [6, 0]})}]
  }
}

function contrast(hex: string) {
  const linear = [1,3,5].map(i => {
    const x = parseInt(hex.slice(i,i+2),16) / 255
    return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4
  })
  return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722 > .179 ? '#000000' : '#ffffff'
}

// Fixed-size strokes stay centred across fonts and text scaling.
function StepMark({plus,color}:{plus:boolean;color:string}){
  const stroke={backgroundColor:color,borderRadius:2}
  return <View accessibilityElementsHidden aria-hidden style={{width:18,height:18,justifyContent:'center',alignItems:'center'}}>
    <View style={[stroke,{width:16,height:2}]}/>
    {plus&&<View style={[stroke,{position:'absolute',height:16,width:2}]}/>}
  </View>
}

export type AddToBagProps = Theme & {
  title: string
  items: readonly [string, string]
  amount: number
  value: number
  onChange: (value: number) => void
}

// Add a garment to the bag and change its quantity in place.
export function AddToBag({
  title, items, amount, value: input, onChange, accent = '#ff5425', dark = false, radius = 14
}: AddToBagProps) {
  const value = Number.isFinite(input) ? Math.min(9, Math.max(0, Math.round(input))) : 0

  const ink = dark ? '#f6f6f7' : '#171719'
  const sub = dark ? '#c1c1c5' : '#55555e'
  const paper = dark ? '#232326' : '#ffffff'
  const mist = dark ? '#343438' : '#f2f2f4'
  const hair = dark ? '#47474b' : '#e5e5e9'
  const paint = markColor(accent, dark)
  const curve = Math.max(0, radius - 4)
  const enter = useChange(value)
  const pieces:Piece[]=["hoodie", "hoodie"]
  const tile=(piece:Piece,height:number,width:number|'100%'='100%')=>{
    const ground={tee:accent,hoodie:'#b9adff',pants:'#a5ccff',jacket:'#cef472',runner:'#ffac88',cap:'#ffcb63'}[piece]
    return <View style={{width,maxWidth:'100%',height,borderRadius:curve,overflow:'hidden',backgroundColor:ground,padding:Math.min(height*.07,9)}}>
      <Textile piece={piece} color={contrast(ground)==='#000000'?'#161619':'#fff'}/>
    </View>
  }

  const motion = useMotionAllowed()
  const flight = React.useRef(new Animated.Value(1)).current
  const was = React.useRef(value)
  React.useEffect(()=>{
    const adding=value>was.current
    was.current=value
    if(!adding||!motion){flight.setValue(1);return}
    flight.setValue(0)
    const tween=Animated.timing(flight,{toValue:1,duration:480,easing:Easing.inOut(Easing.cubic),useNativeDriver:Platform.OS!=='web'})
    tween.start()
    return ()=>tween.stop()
  },[value,flight,motion])


  const label = (content: React.ReactNode, size=14, color=ink, bold=false) =>
    <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={.82}
      style={{fontSize:size, fontWeight:bold?'600':'500', color, flexShrink:1,
        fontVariant:['tabular-nums'], letterSpacing: size>=20 ? -.7 : -.12}}>
      {content}
    </Text>

  const caption = (content: React.ReactNode) => label(content, 12, sub)

  const row = (...cells: React.ReactNode[]) =>
    <View style={{flexDirection:'row', alignItems:'center', justifyContent:'space-between', gap:8}}>
      {cells.map((cell,i)=><React.Fragment key={i}>{cell}</React.Fragment>)}
    </View>

  const flex = (...cells: React.ReactNode[]) =>
    <View style={{flex:1, minWidth:0, gap:4}}>
      {cells.map((cell,i)=><React.Fragment key={i}>{cell}</React.Fragment>)}
    </View>

  const metric = (content: React.ReactNode, size=29) =>
    <Animated.View accessibilityLiveRegion="polite" style={[{minWidth:0, flexShrink:1}, enter]}>
      {label(content, size, ink, true)}
    </Animated.View>

  const button = (text:string, next:number, primary=true, selected?:boolean, disabled=false, hint=text) =>
    <Pressable role="button" disabled={disabled} accessibilityLabel={hint || title}
      accessibilityState={{disabled, selected}} aria-pressed={selected} onPress={() => onChange(next)}
      style={({pressed})=>({minHeight:44, flexGrow:1, flexBasis:0, minWidth:0, alignItems:'center',
        justifyContent:'center',borderRadius:selected!==undefined?Math.min(radius+7,22):radius,paddingHorizontal:4,
        backgroundColor:selected!==undefined?(selected?ink:mist):primary?accent:mist,
        transform:[{scale:pressed?.965:1}],
        opacity:disabled ? .5 : pressed ? .77 : 1, outlineColor:ink})}>
      {text==='+'||text==='−'?<StepMark plus={text==='+'} color={selected!==undefined?(selected?paper:ink):primary?contrast(accent):ink}/>
        :label(text,text.length>4&&selected!==undefined?12:14, selected!==undefined?(selected?paper:ink):primary?contrast(accent):ink, true)}
    </Pressable>

  const stepper = (text:string, min:number, max:number, step=1) =>
    row(button('−',Math.max(min,value-step),false,undefined,value<=min,'Decrease '+title),
      <View style={{flex:1.7,alignItems:'center'}}>{metric(text,20)}</View>,
      button('+',Math.min(max,value+step),true,undefined,value>=max,'Increase '+title))

  const money = (x:number) => '$'+x.toFixed(x%1===0?0:2)

  return <View style={{width:'100%', maxWidth:300, alignSelf:'center', gap:12,
    padding:10, borderRadius:radius+5, borderWidth:1, borderColor:hair, backgroundColor:paper}}>
    <View style={{height:144,flexDirection:'row',gap:6}}>
      <View style={{flex:1,minWidth:0,borderRadius:radius,overflow:'hidden'}}><View style={{height:'100%',backgroundColor:'#b9adff',padding:5}}>
        <Textile piece="hoodie" color="#161619" phase={value*.24}/>
      </View></View>
      <View style={{flex:1.1,minWidth:0,justifyContent:'space-between',paddingVertical:4,paddingLeft:6}}>
        {label('RIFF   /   012',10,sub,true)}
        <View style={{gap:4}}>{label(title,18,ink,true)}{caption(items[0])}</View>
        {metric(money(amount*Math.max(1,value)),22)}
      </View>
      <Animated.View pointerEvents="none" style={{position:'absolute',top:53,left:'21%',opacity:flight.interpolate({inputRange:[0,.13,.67,1],outputRange:[0,1,1,0]}),
        transform:[{translateX:flight.interpolate({inputRange:[0,1],outputRange:[0,72]})},{translateY:flight.interpolate({inputRange:[0,.34,1],outputRange:[0,-36,94]})},
        {scale:flight.interpolate({inputRange:[0,.35,1],outputRange:[.6,1.15,.18]})},{rotate:flight.interpolate({inputRange:[0,1],outputRange:['-12deg','18deg']})}]}}>{tile(pieces[1],54,54)}</Animated.View>
    </View>
    {value?stepper(value+' in bag',0,9):<Pressable role="button" onPress={()=>onChange(1)} style={({pressed})=>({height:46,flexDirection:'row',gap:10,alignItems:'center',justifyContent:'center',borderRadius:radius,backgroundColor:accent,opacity:pressed?.82:1})}>
      <View style={{width:15,height:14,borderRadius:3,borderWidth:1.5,borderColor:contrast(accent),marginTop:3,alignItems:'center'}}><View style={{marginTop:-6,width:8,height:7,borderTopLeftRadius:5,borderTopRightRadius:5,borderWidth:1.5,borderBottomWidth:0,borderColor:contrast(accent)}}/></View>
      {label(items[1],15,contrast(accent),true)}
    </Pressable>}
  </View>
}

export function Example(theme:Theme={}) {
  const [value, setValue] = useState(0)
  return <AddToBag {...theme}
    title="Orbit hoodie"
    items={["Lilac  /  M","Add to bag"]}
    amount={98}
    value={value}
    onChange={setValue} />
}

// Orbit textile studies. Garments are drawn from cubic curves, with no external assets.
type Stitch = [number,number,number,number,number,number,number,number]
type Piece = 'tee' | 'pants' | 'runner' | 'cap' | 'jacket' | 'hoodie'
function weave(piece:Piece,phase=0){
  const paths:Stitch[]=[]
  const draw=(...p:Stitch)=>paths.push(p)
  const mirror=(...p:Stitch)=>{
    draw(...p)
    draw(200-p[0],p[1],200-p[2],p[3],200-p[4],p[5],200-p[6],p[7])
  }
  const lines=(count:number,fn:(t:number)=>void)=>{
    for(let i=0;i<count;i++)fn(i/(count-1))
  }
  const wave=(t:number)=>Math.sin(Math.PI*t)*Math.sin(4.5*t+phase)
  if(piece==='tee'){
    // Collar, dropped shoulders, curved hem.
    lines(19,t=>{
      const w=48+5*t, y=37+137*t
      draw(100-w,y,78,y+37*wave(t)+24*(1-t),121,y-45*wave(t)+24*(1-t),100+w,y)
    })
    lines(3,t=>draw(78-7*t,25+3*t,80-5*t,40+11*t,120+5*t,40+11*t,122+7*t,25+3*t))
    lines(8,t=>mirror(49+18*t,36-7*t,34+32*t,44+10*t,20+24*t,61+8*t,10+30*t,82+16*t))
  }else if(piece==='pants'){
    lines(3,t=>draw(56,21+6*t,78,24+6*t,122,24+6*t,144,21+6*t))
    lines(10,t=>{
      const x=55+43*t
      mirror(x,42,x+13*wave(t)-13,78+12*t,x-15*wave(t)-4,119,32+58*t,177+4*Math.sin(t*3.1))
    })

  }else if(piece==='runner'){
    // Padded ankle, toe box, three flowing outsole ribs.
    lines(10,t=>{
      const y=76+54*t
      draw(18-6*Math.sin(Math.PI*t),y,46+14*t,y+43*(1-t),68+23*t,y-51*(1-t)+35*wave(t),98+33*t,y-23*(1-t))
      draw(98+33*t,y-23*(1-t),115+30*t,y-9*(1-t),133+29*t,99+31*t,172+14*t,105+29*t)
    })
    lines(3,t=>draw(12,136+10*t,64,139+14*t,138,152+9*t,186,141+11*t))
    draw(21,69,51,101,68,61,97,46)
  }else if(piece==='cap'){
    lines(13,t=>{
      const angle=Math.PI*(.07+.86*t)
      draw(82+16*t,43,70+85*t-25*Math.cos(angle),38+3*t,22+152*t,70,23+147*t,130-19*Math.sin(Math.PI*t))
    })
    lines(5,t=>draw(99-74*t,118+18*t,125,106+37*t,159,118+23*t,192-23*t,135+20*t))
  }else{
    const jacket=piece==='jacket'
    if(!jacket){
      lines(6,t=>draw(85-23*t,60-11*t,64-17*t,34-39*t,136+17*t,34-39*t,115+23*t,60-11*t))
      draw(82,60,92,56,108,56,118,60)
    }else{
      lines(3,t=>mirror(97,46+4*t,75,27+10*t,73,28+3*t,60,37+6*t))
      lines(3,t=>draw(74,19+7*t,81,27+6*t,119,27+6*t,126,19+7*t))
    }
    lines(16,t=>{
      const y=(jacket?46:57)+(jacket?125:114)*t
      const x=54-4*Math.sin(t*3.14)
      if(jacket)mirror(x,y,66,y-30*wave(t),78,y+18*wave(t),96,y+18*(1-t))
      else draw(x,y,77,y+34*wave(t)+15*(1-t),121,y-28*wave(t)+15*(1-t),200-x,y)
    })
    lines(7,t=>mirror(34+18*t,(jacket?41:51)+12*(1-t),26+28*t,70,18+26*t,117+18*t,10+30*t,148+9*t))
    lines(2,t=>mirror(11,154+4*t,20,157+4*t,28,160+4*t,39,162+4*t))
    lines(2,t=>draw(54,177+6*t,86,179+6*t,114,179+6*t,146,177+6*t))
  }
  return paths
}

function Textile({piece,color,phase=0}:{piece:Piece;color:string;phase?:number}){
  const [size,measure]=React.useState(100)
  const [offset,setOffset]=React.useState(0)
  const previous=React.useRef(phase)
  React.useEffect(()=>{
    const moved=previous.current!==phase
    previous.current=phase
    if(!moved||Platform.OS!=='web')return
    const media=(globalThis as {matchMedia?:(query:string)=>{matches:boolean}}).matchMedia?.('(prefers-reduced-motion: reduce)')
    if(!media||media.matches)return
    let frame=0, start=0
    const step=(ms:number)=>{
      if(!start)start=ms
      const t=Math.min(1,(ms-start)/520)
      setOffset(t===1||media.matches?0:Math.sin(t*Math.PI)*1.6)
      if(t<1&&!media.matches)frame=requestAnimationFrame(step)
    }
    frame=requestAnimationFrame(step)
    return ()=>cancelAnimationFrame(frame)
  },[phase])
  const lines=React.useMemo(()=>weave(piece,phase+offset),[piece,phase,offset])
  // A single SVG path keeps the web preview sharp at any scale.
  if(Platform.OS==='web'){
    const d=lines.map(([x,y,...rest])=>'M'+x+' '+y+'C'+rest.map(n=>+n.toFixed(2)).join(' ')).join('')
    return React.createElement('svg',{'aria-hidden':true,width:'100%',height:'100%',viewBox:'0 0 200 200',style:{pointerEvents:'none'}},
      React.createElement('path',{d,fill:'none',stroke:color,strokeWidth:3.1,strokeLinecap:'round'}))
  }
  // Flatten the same curves to short strokes for core React Native Views.
  const strokes:React.ReactNode[]=[]
  const scale=size/200,weight=Math.max(.65,scale*3.1)
  for(const [x0,y0,x1,y1,x2,y2,x3,y3] of lines){
    let x=x0,y=y0
    const steps=Math.max(2,Math.min(14,Math.ceil(scale*(Math.hypot(x1-x0,y1-y0)+Math.hypot(x2-x1,y2-y1)+Math.hypot(x3-x2,y3-y2))/8)))
    for(let i=1;i<=steps;i++){
      const t=i/steps,u=1-t
      const point=(a:number,b:number,c:number,d:number)=>a*u*u*u+3*b*t*u*u+3*c*t*t*u+d*t*t*t
      const nx=point(x0,x1,x2,x3),ny=point(y0,y1,y2,y3)
      const length=Math.hypot(ny-y,nx-x)*scale+weight
      strokes.push(<View key={strokes.length} style={{position:'absolute',backgroundColor:color,height:weight,width:length,borderRadius:weight/2,
        top:(y+ny)*scale/2-weight/2,left:(x+nx)*scale/2-length/2,transform:[{rotate:Math.atan2(ny-y,nx-x)+'rad'}]}}/>)
      x=nx;y=ny
    }
  }
  return <View aria-hidden pointerEvents="none" style={{width:'100%',height:'100%',alignItems:'center',justifyContent:'center'}}
    onLayout={e=>measure(Math.min(e.nativeEvent.layout.width,e.nativeEvent.layout.height))}>
    <View style={{width:size,height:size}}>{strokes}</View>
  </View>
}
