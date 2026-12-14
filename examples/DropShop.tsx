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

// https://riffui.com/templates/?screen=DropShop

import * as React from 'react'
import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { ItemCardGroup } from '../native/ItemCardGroup'
import { SegmentedControl } from '../native/SegmentedControl'
import { Button } from '../native/Button'

type Theme = { accent?: string; dark?: boolean; radius?: number }
type Line = { product:number; size:string }

const products = [
  { title:'Orbit hoodie', detail:'Lilac  ·  Heavyweight fleece', price:98 },
  { title:'Orbit tee', detail:'Tangerine  ·  Cotton jersey', price:36 },
  { title:'Shell jacket', detail:'Lime  ·  Windbreaker', price:245 },
]

const fitNotes=[
  'A relaxed fit with dropped shoulders, ribbed cuffs and a double-layer hood.',
  'A boxy short sleeve with a ribbed collar and a straight cut at the hip.',
  'A light shell with a stand collar and room for a sweatshirt underneath.'
]
const sizes=['XS','S','M','L','XL']

const fabrics=['#b9adff','#ff5425','#cdf36e']
const cuts:Piece[]=['hoodie','tee','jacket']
function Swatch({index}:{index:number}){
  return <View aria-hidden style={[s.thumb,{backgroundColor:fabrics[index],padding:3}]}>
    <Textile piece={cuts[index]} color="#161619"/>
  </View>
}
function Look({index,detail,onToggle,radius,wide}:{wide:boolean;index:number;detail:boolean;onToggle:()=>void;radius:number}){
  const progress=useRef(new Animated.Value(0)).current
  const [reduce,set]=useState(true)
  useEffect(()=>{
    let live=true
    const update=(v:boolean)=>{if(live)set(v)}
    const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',update)
    AccessibilityInfo.isReduceMotionEnabled().then(update,()=>update(true))
    return ()=>{live=false;sub.remove()}
  },[])
  useEffect(()=>{
    const toValue=detail?1:0
    if(reduce){progress.setValue(toValue);return}
    const zoom=Animated.timing(progress,{toValue,duration:320,easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web'})
    zoom.start()
    return ()=>zoom.stop()
  },[progress,reduce,detail])
  const label=detail?'Full view':'Detail'
  return <Pressable role="button" onPress={onToggle} accessibilityLabel={label} aria-pressed={detail}
    style={({pressed})=>[s.frame,wide&&{aspectRatio:1.14,minHeight:406,maxHeight:495},{borderRadius:radius,backgroundColor:fabrics[index],opacity:pressed?.94:1}]}>
    <Animated.View style={{width:'100%',height:'100%',padding:9,transform:[
      {scale:progress.interpolate({inputRange:[0,1],outputRange:[1,2.8]})},
      {rotate:progress.interpolate({inputRange:[0,1],outputRange:['0deg','-19deg']})}
    ]}}>
      <Textile piece={cuts[index]} color="#161619" phase={detail?.76:0}/>
    </Animated.View>
    <View style={s.caption}><View aria-hidden style={s.frames}><View style={s.front}/></View>
      <Text style={s.link}>{label}</Text></View>
  </Pressable>
}

// Render inside your application's safe area.
export default function DropShop({accent='#ff5425',dark=false,radius=16}: Theme) {
  const ink=dark?'#fbfaf7':'#161619'
  const paper=dark?'#151517':'#ffffff'
  const muted=dark?'#bdbdc6':'#56565d'
  const edge=dark?'#333338':'#e6e6e9'
  const theme={accent,dark,radius:Math.min(radius,12)}
  const [width,measure]=useState(0)
  const wide=width>=700
  const gap=wide?Math.min(48,Math.round(width*.043)):12
  const [guide,showGuide]=useState(false)
  const [index,select]=useState(0)
  const [detail,flip]=useState(false)
  const [size,resize]=useState('M')
  const [bag,update]=useState<Line[]>([])
  const [open,viewBag]=useState(false)
  const [line,pick]=useState(0)
  const [added,confirm]=useState(false)
  const product=products[index]
  const total=bag.reduce((sum,item)=>sum+products[item.product].price,0)
  useEffect(()=>{
    if(!added)return
    const id=setTimeout(()=>confirm(false),1300)
    return ()=>clearTimeout(id)
  },[added,bag])
  function add(){
    pick(bag.length)
    update(old=>[...old,{product:index,size}])
    confirm(true)
  }
  function remove(){
    pick(Math.max(0,line-1))
    update(old=>old.filter((_,i)=>i!==line))
    confirm(false)
  }
  const step=sizes.indexOf(size)-2
  const measurements=[
    {name:'Chest',value:[120,112,124][index]+step*4},
    {name:'Length',value:[69,71,73][index]+step*2},
    {name:'Sleeve',value:[63,23,65][index]+step}
  ]
  return <ScrollView onLayout={e=>measure(Math.round(e.nativeEvent.layout.width))}
    style={{width:'100%',flex:1,backgroundColor:paper}}
    contentContainerStyle={{alignItems:'center',paddingHorizontal:wide?28:14,paddingBottom:wide?28:20}}>
    <View style={{width:'100%',maxWidth:1180}}>
      <View style={[s.heading,wide&&{height:78}]}>
        <View style={s.signature}>
          <Text style={[s.wordmark,{color:ink}]}>RIFF</Text>
          <View style={[s.tag,{backgroundColor:accent}]}/>
          {wide&&<Text style={[s.note,{color:muted,marginLeft:14,marginBottom:4}]}>Studio essentials</Text>}
        </View>
        <Pressable role="button" onPress={()=>{viewBag(v=>!v);flip(false)}} style={({pressed})=>[s.bagAction,{opacity:pressed?.6:1,outlineColor:ink}]}>
          {!open&&<View aria-hidden style={[s.bag,{borderColor:ink}]}><View style={[s.handle,{borderColor:ink}]}/></View>}
          <Text style={[s.link,{color:ink,fontSize:wide?15:13}]}>{open?'Back to shop':'Bag ('+bag.length+')'}</Text>
        </Pressable>
      </View>
      <View style={{flexDirection:wide?'row':'column',gap,alignItems:wide?'center':'stretch'}}>
        {(!open||wide)&&<View style={wide?{flex:1.15}:undefined}>
          <Look index={open&&bag[line]?bag[line].product:index} detail={detail} wide={wide} radius={radius} onToggle={()=>flip(v=>!v)}/>
        </View>}
        <View style={wide?{flex:1}:undefined}>
          {open?<View style={{gap:18}}>
            <Text style={[s.title,{color:ink}]}>Your bag</Text>
            {bag.length?<><View style={{alignItems:'center'}}>
              <ItemCardGroup {...theme} label="Bag items" items={bag.map(({product:i,size:chosen})=>({
                title:products[i].title, detail:'Size '+chosen, value:'$'+products[i].price,
                art:<Swatch index={i}/>
              }))} selected={line} onSelect={next=>{pick(next);flip(false)}}/>
              </View>
              <View style={s.between}>
                <Text style={[s.note,{color:muted}]}>Subtotal</Text>
                <Text style={[s.price,{color:ink}]}>${total}</Text>
              </View>
              <Button {...theme} label="Remove item" onPress={remove} variant="outline"/>
            </>:<Text style={[s.note,{color:muted}]}>Your bag is empty.</Text>}
            <Button {...theme} label="Continue shopping" onPress={()=>{viewBag(false);flip(false)}}/>
          </View>:<View style={{gap:wide?19:12}}>
            <View style={s.between}>
              <View style={s.gallery} role="radiogroup" accessibilityLabel="Collection">
                {products.map((p,i)=><Pressable key={p.title} role="radio" aria-checked={index===i} accessibilityLabel={p.title}
                  onPress={()=>{select(i);confirm(false);flip(false)}} style={({pressed})=>[s.swatch,{
                    borderColor:index===i?ink:edge,opacity:pressed?.72:1,outlineColor:ink
                  }]}>
                  <Swatch index={i}/>
                </Pressable>)}
              </View>
              <Text style={[s.counter,{color:muted}]}>0{index+1} / 03</Text>
            </View>
            <View style={{gap:6}}>
              <View style={s.between}>
                <Text role="heading" aria-level={2} style={[s.title,{color:ink},wide&&{fontSize:width>900?34:27,lineHeight:39,letterSpacing:-1.3}]}>{product.title}</Text>
                <Text style={[s.price,{color:ink},wide&&{fontSize:22}]}>${product.price}</Text>
              </View>
              <Text style={[s.note,{color:muted},wide&&{fontSize:15,lineHeight:21}]}>{product.detail}</Text>
              {wide&&<Text style={{color:ink,fontSize:15,lineHeight:21,marginTop:6}}>{fitNotes[index]}</Text>}
            </View>
            <View>
              {wide&&<View style={[s.between,{borderTopWidth:1,borderColor:edge}]}>
                <Text style={{color:ink,fontWeight:'600',fontSize:14}}>Size</Text>
                <Pressable role="button" aria-expanded={guide} style={{minHeight:44,justifyContent:'center'}}
                  onPress={()=>showGuide(value=>!value)}>
                  <Text style={{color:muted,textDecorationLine:'underline',fontSize:14}}>{guide?'Hide measurements':'Size guide'}</Text>
                </Pressable>
              </View>}
              <SegmentedControl {...theme} options={sizes} label="Size" value={size} onChange={v=>{resize(v);confirm(false)}}/>
              {guide&&<View style={[s.between,{paddingVertical:12}]}>
                {measurements.map(m=><View key={m.name} style={{gap:3}}>
                  <Text style={[s.note,{color:muted}]}>{m.name}</Text>
                  <Text style={{color:ink,fontWeight:'600'}}>{m.value} cm</Text>
                </View>)}
              </View>}
            </View>
            <Button {...theme} label={added?'Added · '+size:'Add to bag · $'+product.price} onPress={add}/>
            <View style={[s.between,{minHeight:wide?22:44}]}>
              <Text style={{color:muted,fontSize:13}} accessibilityLiveRegion="polite">
                {bag.length?'Bag · '+bag.length+' · $'+total:wide?'Drop 12   /   Orbit collection':'Studio essentials'}
              </Text>
              {!wide&&<Pressable role="button" aria-expanded={guide} style={{minHeight:44,justifyContent:'center'}}
                onPress={()=>showGuide(value=>!value)}>
                <Text style={{color:muted,textDecorationLine:'underline',fontSize:13}}>{guide?'Hide guide':'Size guide'}</Text>
              </Pressable>}
            </View>
          </View>}
        </View>
      </View>
    </View>
  </ScrollView>
}

const s=StyleSheet.create({
  heading:{height:55,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  signature:{flexDirection:'row',alignItems:'flex-end',gap:4},
  wordmark:{fontWeight:'900',fontSize:27,letterSpacing:-1.9,lineHeight:29},
  tag:{width:6,height:6,marginBottom:5,borderRadius:1},
  bagAction:{flexDirection:'row',gap:7,minHeight:44,alignItems:'center'},
  bag:{width:14,height:13,borderWidth:1.6,borderRadius:3,alignItems:'center',marginTop:3},
  handle:{width:7,height:5,borderWidth:1.4,borderBottomWidth:0,borderTopLeftRadius:5,borderTopRightRadius:5,marginTop:-6},
  frame:{width:'100%',aspectRatio:1.42,minHeight:199,maxHeight:310,backgroundColor:'#e9e9eb',overflow:'hidden'},
  caption:{position:'absolute',bottom:10,right:10,flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:10,
    backgroundColor:'#141414dc',borderRadius:40,height:30},
  frames:{width:11,height:9,borderRadius:2,borderWidth:1,borderColor:'#efeff2',marginTop:2},
  front:{position:'absolute',top:-4,left:2,width:11,height:9,borderRadius:2,borderWidth:1,borderColor:'#fff',backgroundColor:'#242424'},
  link:{fontSize:12,lineHeight:16,fontWeight:'600',color:'#ffffff'},
  between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  gallery:{flexDirection:'row',gap:6},
  swatch:{width:48,height:48,borderRadius:10,padding:2,borderWidth:1.5,alignItems:'center',justifyContent:'center'},
  thumb:{width:40,height:40,borderRadius:7,backgroundColor:'#eeeef0'},
  counter:{fontSize:12,fontVariant:['tabular-nums'],letterSpacing:.45,fontWeight:'500'},
  title:{fontSize:23,letterSpacing:-.85,lineHeight:27,fontWeight:'700',flexShrink:1},
  price:{fontSize:18,lineHeight:24,fontWeight:'600',letterSpacing:-.45},
  note:{fontSize:13,lineHeight:17},
})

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
