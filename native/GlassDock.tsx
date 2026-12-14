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

// Category: Glass
// https://riffui.com/components/glass-dock/

import React, { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, PanResponder, Pressable, Platform, Text, StyleSheet, View } from 'react-native'
type Theme = { accent?: string; dark?: boolean; radius?: number; paused?: boolean }

export type GlassDockProps = Theme & Optics & {
  items: readonly string[]
  value: number
  onChange: (index:number)=>void
}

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
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
    }
    let active = true
    const handle = (value: boolean) => { if (active) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', handle)
    AccessibilityInfo.isReduceMotionEnabled().then(handle, () => handle(true))
    return () => { active = false; sub.remove() }
  }, [])
  return reduced
}

/**
 * Optional iOS 26 adapter. Install with: npx expo install expo-glass-effect
 * Replace the const declaration below by: import * as glass from 'expo-glass-effect'
 * No Expo dependency is needed for the web lens or portable fallback.
 */
type GlassAPI = { isLiquidGlassAvailable():boolean; isGlassEffectAPIAvailable():boolean; GlassView: React.ComponentType<any> }
const glass: GlassAPI | undefined = undefined

type Optics = {
  /** Web diffusion in CSS pixels. iOS controls its own optics. */
  blur?:number
  refraction?:number
  tint?:number
  bevel?:number
  /** Turn the sample wallpaper off to place the control over your app. */
  scene?:boolean
  /** Freeze the wallpaper without disabling actions. */
  paused?:boolean
}

const web=Platform.OS==='web'
const clamp=(v:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
function canUseGlass(api?:GlassAPI){
  return Platform.OS==='ios' && api?.isGlassEffectAPIAvailable() && api.isLiquidGlassAvailable()
}

// All canvas operations stay in the browser branch. No DOM types are needed
// in a native project. Both layers sample the same local artwork.
type Backdrop = React.RefObject<any>
// A slightly oversized print lets the highlights travel under a fixed lens.
// Both layers use the same crop, even while the control changes shape.
function makePrint(paper:any,scale:number,blur:number,accent:string,dark:boolean){
  const w=Math.round(paper.clientWidth*scale),h=Math.round(paper.clientHeight*scale)
  if(!w||!h)return null
  const key=[w,h,blur,accent,dark].join('/')
  if(paper.print?.key===key)return paper.print
  paper.width=w;paper.height=h
  const padX=Math.ceil(w*.22),padY=Math.ceil(h*.17)
  const pw=w+padX*2,ph=h+padY*2
  const layer=()=>{
    const c=paper.ownerDocument.createElement('canvas')
    c.width=pw;c.height=ph
    return c.getContext('2d',{willReadFrequently:true})
  }
  const ctx=layer(),fx=layer()
  if(!ctx||!fx)return null
  ctx.save()
  ctx.setTransform(w/360,0,0,h/262,padX,padY)
  const fill=(g:any)=>{ctx.fillStyle=g;ctx.fillRect(-120,-90,620,450)}
  const g=ctx.createLinearGradient(...axis)
  const colors=dark?night:day
  const stops=[0,.24,.365,.50,.568,.613,.735,.9,1]
  colors.forEach((v,i)=>g.addColorStop(stops[i],v))
  fill(g)
  const light=ctx.createRadialGradient(122,156,0,122,156,170)
  light.addColorStop(0,accent);light.addColorStop(1,'transparent')
  ctx.globalAlpha=.22
  fill(light)
  ctx.globalAlpha=1
  // Fine, offset contours make the bend at the rim easy to see.
  ctx.lineWidth=clamp(.86*394/paper.clientWidth,.46,.86)
  for(let i=1;i<190;i++){
    const r=clamp(6.1*430/paper.clientWidth,3.55,6.1)*i
    const a=grain+i*.019
    ctx.beginPath()
    ctx.ellipse(origin[0]+Math.sin(a*2)*22,origin[1]-Math.cos(a)*15,r,r*1.12,-.33,0,2*Math.PI)
    ctx.strokeStyle='rgba(255,255,255,'+(.34+.13*Math.cos(i*.13))+')'
    ctx.stroke()
  }
  ctx.restore()
  if(blur>0&&'filter' in fx){
    fx.filter='blur('+(blur*scale)+'px)'
    fx.drawImage(ctx.canvas,0,0)
  }else if(blur>0){
    const sw=Math.max(1,Math.round(pw/(blur*scale*1.38))),sh=Math.max(1,Math.round(ph/(blur*scale*1.38)))
    fx.drawImage(ctx.canvas,0,0,sw,sh)
    fx.drawImage(fx.canvas,0,0,sw,sh,0,0,pw,ph)
  }else fx.drawImage(ctx.canvas,0,0)
  const base=paper.getContext('2d')
  return paper.print={key,pw,ph,padX,padY,base,canvas:ctx.canvas,
    sharp:ctx.getImageData(0,0,pw,ph).data,soft:fx.getImageData(0,0,pw,ph).data}
}


// Incident rays are perpendicular to the screen. A cubic shoulder rounds
// the edge. Snell's law maps the slope to travel through the sheet.
function profile(bevel:number,refraction:number){
  const count=256
  const offsets=new Float32Array(count+1)
  for(let k=0;k<count;k++){
    const u=1-(k+.5)/count
    const z=Math.cbrt(1-u*u*u)
    const incident=Math.atan(2.5*u*u/(z*z))
    const transmitted=Math.asin(Math.sin(incident)/1.48)
    offsets[k]=refraction*(.91+.42*z)*Math.tan(incident-transmitted)
  }
  return (depth:number)=>offsets[Math.min(count,Math.floor(depth*count/bevel))]
}

function renderLens(node:any,paper:any,radius:number,blur:number,refraction:number,tint:number,bevel:number,accent:string,dark:boolean){
  const w=node.clientWidth,h=node.clientHeight
  const ctx=node.getContext('2d')
  if(!w||!h||!ctx)return ''
  const scale=paper?Math.min(1120/Math.max(1,paper.clientWidth),clamp((globalThis as any).devicePixelRatio||1,1.5,2)):1
  const W=node.width=Math.round(w*scale),H=node.height=Math.round(h*scale)
  const print=paper?makePrint(paper,scale,blur,accent,dark):null
  if(paper&&!print)return ''
  const r=Math.min(w/2,h/2,radius),edge=Math.max(.5,Math.min(bevel,r,h*.4))
  const bend=profile(edge,refraction),maxShift=Math.max(1,refraction*1.25)
  const frame=ctx.createImageData(W,H),dst=frame.data
  const source=new Int32Array(W*H),fringe=new Int32Array(W*H)
  const focus=new Float32Array(W*H),gain=new Float32Array(W*H),fill=new Float32Array(W*H)
  const shade=clamp(tint/100,0,.8)
  const zoom=1-refraction*.0031
  // Compute normals and ray travel once. Only texture coordinates change at rest.
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const dx=(x+.5-W/2)/scale,dy=(y+.5-H/2)/scale
    const ax=Math.abs(dx)-w/2+r,ay=Math.abs(dy)-h/2+r
    const a=Math.max(0,ax),b=Math.max(0,ay),l=Math.sqrt(a*a+b*b)
    const depth=r-l-Math.min(0,Math.max(ax,ay))
    if(depth<0)continue
    const nx=Math.sign(dx)*(l?a/l:Number(ax>ay))
    const ny=Math.sign(dy)*(l?b/l:Number(ax<=ay))
    const d=bend(depth),i=y*W+x
    dst[i*4+3]=255
    if(!print){
      dst[4*i]=127.5-127*nx*d/maxShift
      dst[4*i+1]=127.5-127*ny*d/maxShift
      dst[4*i+2]=128
      continue
    }
    const rim=clamp(1-depth/edge),light=Math.abs(nx*.61+ny*.792)
    const reflection=light**4
    const mirror=clamp((rim-.78)*5)*.84
    const shift=d*(1-1.65*mirror)
    const u=Math.round(clamp(paper.width/2+(dx*zoom-nx*shift)*scale,3,paper.width-4))
    const v=Math.round(clamp(paper.height/2+(dy*zoom-ny*shift)*scale,3,paper.height-4))
    source[i]=4*(print.pw*v+u)
    fringe[i]=4*(Math.round(clamp(d*.04*scale*nx,-2,2))+print.pw*Math.round(clamp(d*.04*scale*ny,-2,2)))
    // A trace of the fine print survives light diffusion under the polished surface.
    focus[i]=rim*rim+(1-rim*rim)*clamp((9-blur)*.067)
    const caustic=clamp(1-Math.abs(depth-edge*.59)/(edge*.35))
    const glint=clamp(1-Math.abs(depth-1.05)*.64)*(.09+.92*reflection)+rim**3*(.06+.34*reflection)+.2*caustic**2*(1-reflection)
    const wash=(.11+shade*.65)*(1-.9*rim)
    const k=clamp(wash+glint)
    gain[i]=(1-k)*(1-.34*rim*(1-reflection))
    fill[i]=k*255
  }
  if(!print)return node.toDataURL()
  const {base,canvas,pw,sharp,soft,padX,padY}=print
  paper.draw=()=>{
    const time=paper.time||0
    const x=Math.round(padX*(1+.58*Math.sin(time*.67)+.31*(paper.px||0)))
    const y=Math.round(padY*(1+.55*Math.sin(time*.88)+.34*(paper.py||0)))
    base.drawImage(canvas,-x,-y)
    const offset=4*(y*pw+x)
    for(let i=0;i<source.length;i++){
      if(!source[i])continue
      const j=source[i]+offset,fr=fringe[i],a=focus[i],m=gain[i],t=fill[i]
      for(let c=0;c<3;c++){
        const pos=j+c+(c-1)*fr
        const value=soft[pos]+(sharp[pos]-soft[pos])*a
        dst[4*i+c]=value*m+t
      }
    }
    ctx.putImageData(frame,0,0)
    paper.offset=offset
    paper.bubble?.()
  }
  paper.draw()
  return ''
}

function useWallpaperMotion(paper:Backdrop,enabled:boolean){
  const reduced=useReducedMotion()
  useEffect(()=>{
    const el=paper.current
    if(!web||!el||!enabled)return
    if(reduced){el.px=el.py=el.time=0;el.draw?.();return}
    const root=el.parentElement,doc=el.ownerDocument
    let x=0,y=0,last=0,raf=0,visible=false
    const tick=(now:number)=>{
      if(now-last>30){
        el.time=(el.time||0)+Math.min(50,now-last)/1000
        el.px=(el.px||0)*.83+x*.17
        el.py=(el.py||0)*.83+y*.17
        el.draw?.()
        last=now
      }
      raf=requestAnimationFrame(tick)
    }
    const sync=()=>{
      cancelAnimationFrame(raf)
      if(!doc.hidden&&visible)raf=requestAnimationFrame(tick)
    }
    const move=(e:any)=>{
      const r=root.getBoundingClientRect()
      x=clamp((e.clientX-r.left)/r.width*2-1,-1,1)
      y=clamp((e.clientY-r.top)/r.height*2-1,-1,1)
    }
    const reset=()=>{x=y=0}
    const Observer=(globalThis as any).IntersectionObserver
    const observer=Observer?new Observer(([entry]:any[])=>{visible=entry.isIntersecting;sync()}):null
    if(observer)observer.observe(root)
    else{visible=true;sync()}
    doc.addEventListener('visibilitychange',sync)
    root.addEventListener('pointermove',move,{passive:true})
    root.addEventListener('pointerleave',reset)
    return ()=>{
      cancelAnimationFrame(raf)
      observer?.disconnect()
      doc.removeEventListener('visibilitychange',sync)
      root.removeEventListener('pointermove',move)
      root.removeEventListener('pointerleave',reset)
    }
  },[paper,enabled,reduced])
}


function useLight(){
  const reduced=useReducedMotion()
  if(!web||reduced)return {}
  return {
    onPointerMove:(e:any)=>{
      const el=e.currentTarget, r=el.getBoundingClientRect?.()
      if(!r || !r.width || !r.height)return
      el.style.setProperty('--beam-x',100*(e.clientX-r.left)/r.width+'%')
      el.style.setProperty('--beam-y',100*(e.clientY-r.top)/r.height+'%')
    },
    onPointerLeave:(e:any)=>{
      e.currentTarget.style?.removeProperty('--beam-x')
      e.currentTarget.style?.removeProperty('--beam-y')
    }
  }
}
function useSolid(){
  const [solid,reduce]=useState(false)
  useEffect(()=>{
    if(Platform.OS==='ios'){
      let active=true
      const update=(v:boolean)=>{if(active)reduce(v)}
      const sub=AccessibilityInfo.addEventListener('reduceTransparencyChanged',update)
      AccessibilityInfo.isReduceTransparencyEnabled().then(update,()=>update(true))
      return ()=>{active=false;sub.remove()}
    }
    if(!web)return
    const media=(globalThis as any).matchMedia?.('(prefers-reduced-transparency: reduce)')
    const sync=()=>reduce(Boolean(media?.matches))
    sync()
    media?.addEventListener?.('change',sync)
    return ()=>media?.removeEventListener?.('change',sync)
  },[])
  return solid
}

const canvasStyle={position:'absolute',top:0,left:0,width:'100%',height:'100%',pointerEvents:'none'}
function Wallpaper({paper,dark,accent,paused}:{paper:Backdrop,dark:boolean,accent:string,paused?:boolean}){
  const bands=dark?night:day
  const reduce=useReducedMotion()
  const wave=useRef(new Animated.Value(0)).current
  useEffect(()=>{
    if(web||reduce||paused){wave.setValue(0);return}
    const loop=Animated.loop(Animated.sequence([1,-1,0].map((toValue,i)=>Animated.timing(wave,{toValue,duration:i===1?8500:4250,useNativeDriver:true}))))
    loop.start()
    return ()=>loop.stop()
  },[reduce,paused,wave])
  if(web)return React.createElement('canvas',{ref:paper,'aria-hidden':true,style:{...canvasStyle,background:'linear-gradient(125deg,'+bands.join(',')+')'}})
  return <Animated.View pointerEvents="none" aria-hidden style={{position:'absolute',inset:-48,
    backgroundColor:bands[3],experimental_backgroundImage:'linear-gradient(140deg,'+bands.join(',')+')',
    transform:[{translateX:wave.interpolate({inputRange:[-1,1],outputRange:[-34,34]})}]}}>
    <View style={{position:'absolute',backgroundColor:accent,opacity:.11,inset:0}}/>
    {Array.from({length:41},(_,i)=><View key={i} style={{position:'absolute',borderRadius:350,
      borderWidth:1,borderColor:'#ffffff61',width:156+14*i,height:156+14*i,bottom:-131-7*i,left:56-7*i}}/>)}
  </Animated.View>
}

const shadow=web?{boxShadow:'0 16px 27px -6px #110f5252,0 3px 5px -2px #0710313d'} as object:{shadowOffset:{width:0,height:6},shadowColor:'#0b0925',shadowOpacity:.25,shadowRadius:10,elevation:6}
function Lens({paper,scene,paused,radius,dark,accent,blur=4,refraction=16,tint=26,bevel=18}:Optics & {paper:Backdrop,radius:number,dark:boolean,accent:string}){
  const id='glass'+React.useId().replace(/[^a-zA-Z0-9]/g,'')
  const solid=useSolid()
  useWallpaperMotion(paper,!!scene&&!solid&&!paused)
  const ref=useRef<any>(null)
  const [field,update]=useState({w:0,h:0,map:''})
  const {w,h,map}=field
  const wantsMap=web&&!scene&&!!(globalThis as any).chrome&&refraction>0
  React.useLayoutEffect(()=>{
    const node=ref.current
    if(!web||!node||(!scene&&!wantsMap))return
    let lastSize=''
    const paint=()=>{
      const size=[node.clientWidth,node.clientHeight,paper.current?.clientWidth,paper.current?.clientHeight].join('/')
      if(size===lastSize)return
      lastSize=size
      const img=renderLens(node,scene?paper.current:null,radius,blur,refraction,tint,bevel,accent,dark)
      if(!scene&&img)update({w:node.width,h:node.height,map:img})
    }
    paint()
    const Observer=(globalThis as any).ResizeObserver
    if(!Observer)return
    const observer=new Observer(paint)
    observer.observe(node)
    if(paper.current)observer.observe(paper.current)
    return ()=>observer.disconnect()
  },[paper,scene,wantsMap,radius,blur,refraction,tint,bevel,accent,dark])
  const Native=canUseGlass(glass)&&!solid?(glass as GlassAPI|undefined)?.GlassView:undefined
  const alpha=clamp(tint/100,0,.8)
  const tone=!scene&&dark?'14,17,28':'248,250,255'
  const color='rgba('+tone+','+(solid?1:clamp((scene ? .18 : dark ? .51 : .5)+alpha*.46))+')'
  const filter='blur('+blur+'px) saturate(145%)'
  const create=React.createElement
  const surface=web&&!solid&&!scene?{
    backdropFilter:filter+(wantsMap&&map?' url(#'+id+')':''),
    WebkitBackdropFilter:filter,
  } as object:{}
  const glow=web&&!solid?{
    backgroundImage:'radial-gradient(ellipse at var(--beam-x,18%) var(--beam-y,0%),#ffffff14,transparent 51%),linear-gradient(153deg,#ffffff0a,transparent 43%,#110f2412)',
    boxShadow:'inset 0 1px 0 #ffffffbf,inset 1px 0 1px #ffffff57,inset -1px -1px 1px #ffffff75,inset 0 -3px 6px #ffffff59,inset 0 -8px 14px #1a286437',
  } as object:{}
  return <View aria-hidden pointerEvents="none" style={[StyleSheet.absoluteFill,{borderRadius:radius,overflow:'hidden'}]}>
    {wantsMap&&map?create('svg',{width:0,height:0,'aria-hidden':true,style:{position:'absolute'}},
      create('defs',null,create('filter',{id,x:'0%',y:'0%',width:'100%',height:'100%',colorInterpolationFilters:'sRGB'},
        create('feImage',{href:map,x:0,y:0,width:w,height:h,preserveAspectRatio:'none',result:'normals'}),
        create('feDisplacementMap',{in:'SourceGraphic',in2:'normals',xChannelSelector:'R',yChannelSelector:'G',scale:refraction*2.5})))):null}
    {Native?<Native isInteractive glassEffectStyle={scene?"clear":"regular"} colorScheme={dark&&!scene?'dark':'light'} tintColor={'rgba('+tone+','+alpha*.5+')'} style={[StyleSheet.absoluteFill,{borderRadius:radius}]}/>:
      <View style={[StyleSheet.absoluteFill,{borderRadius:radius,backgroundColor:color},surface]}/>}
    {web&&create('canvas',{ref,'aria-hidden':true,style:{...canvasStyle,visibility:scene&&!solid?'visible':'hidden'}})}
    <View style={[StyleSheet.absoluteFill,{borderRadius:radius},glow]}/>
    {web&&!solid&&<View style={[StyleSheet.absoluteFill,{borderRadius:radius},{
      padding:1.55,
      backgroundImage:'radial-gradient(ellipse 52% 135% at var(--beam-x,18%) var(--beam-y,0%),#fff,transparent 82%)',
      mask:'linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0)',maskComposite:'exclude',
    } as object]}/>}
  </View>
}

const axis=[46,-40,308,296]
const origin=[83,353],grain=0
const night=['#163372','#376ccc','#7096df','#ffae72','#ffe8b5','#fff5d5','#7396df','#3155a9','#193673']
const day=['#2d4d9d','#4c7cd6','#90abef','#ffaf7b','#ffe6ab','#fffae2','#82aceb','#466dcc','#264795']

function Glyph({i,color}:{i:number,color:string}){
  const area={width:24,height:24,alignItems:'center' as const,justifyContent:'center' as const}
  const ink={borderColor:color}
  const fill={backgroundColor:color}
  return <View style={area} aria-hidden>
    {i===0?<View style={{alignItems:'center'}}>
      <View style={[ink,{width:15,height:15,borderLeftWidth:2.2,borderTopWidth:2.2,borderTopLeftRadius:3,transform:[{rotate:'45deg'}]}]}/>
      <View style={[ink,{position:'absolute',top:6,width:17,height:11,borderWidth:2.2,borderTopWidth:0,borderBottomLeftRadius:4,borderBottomRightRadius:4}]}/>
      <View style={[fill,{width:2.3,height:6,marginTop:-4,borderRadius:2}]}/>
    </View>:i===1?<View style={{flexDirection:'row',gap:2,alignItems:'center'}}>
      {[8,16,22,12,7].map((h,j)=><View key={j} style={[fill,{height:h,width:2.6,borderRadius:2}]}/>)}
    </View>:i===2?<View style={{flexDirection:'row',gap:3}}>
      {[0,1,2].map(n=><View key={n} style={[fill,{height:18,width:3,borderRadius:2,marginLeft:n===2?2:0,transform:[{rotate:n===2?'-16deg':'0deg'}]}]}/>)}
    </View>:<View style={{flexDirection:'row',gap:3.5}}>
      {[0,1,2].map(n=><View key={n} style={[fill,{width:4.4,height:4.4,borderRadius:4}]}/>)}
    </View>}
  </View>
}

// A second, convex surface samples the track at the current animation position.
// Precompute the ray field once per size. Each drag then only updates the pixels.
function MovingLens({paper,position,count,dark,accent,blur=4,refraction=16,bevel=18,tint=26,radius}:Optics & {
  paper:Backdrop, position:Animated.Value, count:number, dark:boolean, accent:string, radius:number
}){
  const node=useRef<any>(null)
  const solid=useSolid()
  React.useLayoutEffect(()=>{
    const canvas=node.current, bg=paper.current
    if(!canvas||!bg||solid)return
    const ctx=canvas.getContext('2d')
    if(!ctx)return
    let at=0,paint:()=>void=()=>{}
    function prepare(){
      const width=canvas.clientWidth,height=canvas.clientHeight
      if(!width||!height||!bg.print)return
      const scale=bg.width/bg.clientWidth
      const w=canvas.width=Math.round(width*scale),h=canvas.height=Math.round(height*scale)
      const image=ctx.createImageData(w,h),out=image.data
      const offset=new Int32Array(w*h),glint=new Float32Array(w*h),wash=new Float32Array(w*h)
      const r=Math.min(width/2,height/2,radius),edge=Math.max(1,Math.min(bevel*.73,r))
      const bend=profile(edge,refraction*.88)
      const magnify=1-refraction*.006
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const dx=(x+.5-w/2)/scale,dy=(y+.5-h/2)/scale
        const a=Math.abs(dx)-width/2+r,b=Math.abs(dy)-height/2+r
        const l=Math.hypot(Math.max(0,a),Math.max(0,b))
        const distance=r-l-Math.min(0,Math.max(a,b)),k=y*w+x
        if(distance<0)continue
        const nx=Math.sign(dx)*(l?Math.max(0,a)/l:Number(a>b))
        const ny=Math.sign(dy)*(l?Math.max(0,b)/l:Number(a<=b))
        const shift=bend(distance)
        const sy=Math.floor(clamp(bg.height/2+(dy*magnify-ny*shift)*scale,0,bg.height-1))
        offset[k]=4*(sy*bg.print.pw+Math.round((dx*magnify-nx*shift)*scale))
        const rim=clamp(1-distance/edge)
        const light=Math.abs(nx*.65+ny*.76)
        glint[k]=clamp(rim**3*(.24+light**3*.81)+.28*clamp(1-Math.abs(rim-.52)*4))
        wash[k]=(.49+tint*.003)*(1-rim*.93)
        out[4*k+3]=255
      }
      paint=()=>{
        const center=bg.offset+4*Math.round(bg.width/2+(at-(count-1)*.5)*(w+2*scale))
        for(let i=0;i<offset.length;i++){
          if(!out[4*i+3])continue
          const j=offset[i]+center
          for(let c=0;c<3;c++){
            const light=bg.print.sharp[j+c]*.23+bg.print.soft[j+c]*.77
            const m=light+(255-light)*wash[i]
            out[4*i+c]=m+(255-m)*glint[i]
          }
        }
        ctx.putImageData(image,0,0)
      }
      bg.bubble=paint
      paint()
    }
    const listener=position.addListener(({value})=>{at=clamp(value,0,count-1);paint()})
    const update=()=>{
      const item=canvas.getBoundingClientRect(),rail=bg.getBoundingClientRect()
      if(item.width)at=clamp((item.left+item.width/2-rail.left-rail.width/2)/item.width+(count-1)/2,0,count-1)
      prepare()
    }
    const frame=requestAnimationFrame(update)
    const Observer=(globalThis as any).ResizeObserver
    const watcher=Observer?new Observer(update):null
    watcher?.observe(canvas)
    watcher?.observe(bg)
    return ()=>{bg.bubble=null;position.removeListener(listener);watcher?.disconnect();cancelAnimationFrame(frame)}
  },[paper,position,count,dark,accent,radius,refraction,blur,bevel,tint,solid])
  return web&&!solid?React.createElement('canvas',{ref:node,'aria-hidden':true,style:{...canvasStyle,borderRadius:radius}}):null
}

export function GlassDock({items,value,onChange,accent='#ff5425',dark=false,radius=14,scene=false,...optics}:GlassDockProps){
  const light=useLight()
  const paper=useRef<any>(null)
  const reduced=useReducedMotion()
  const tools=items.slice(0,4)
  const index=clamp(value,0,Math.max(0,tools.length-1))
  const pos=useRef(new Animated.Value(index)).current
  const refs=useRef<(View|null)[]>([])
  const width=useRef(256)
  const inFlight=useRef(false)
  const target=useRef(index)
  const corner=radius+21
  function glide(next:number){
    if(reduced){pos.setValue(next);return}
    Animated.spring(pos,{toValue:next,stiffness:325,damping:26,mass:.76,useNativeDriver:false}).start()
  }
  useEffect(()=>{
    target.current=index
    glide(index)
    return ()=>pos.stopAnimation()
  },[pos,index,reduced])
  const solid=useSolid()
  if(!tools.length)return null
  const keys=(i:number)=>!web?{}:{
    onKeyDown(e:{key:string;preventDefault():void}){
      const size=tools.length
      const next:Record<string,number>={ArrowLeft:(i+size-1)%size,ArrowRight:(i+1)%size,Home:0,End:size-1}
      const n=next[e.key]
      if(typeof n!=='number')return
      e.preventDefault()
      refs.current[n]?.focus()
      onChange(n)
    }
  }
  const track=(x:number)=>{
    if(!Number.isFinite(x))return
    const at=clamp(x*tools.length/width.current-.5,0,tools.length-1)
    target.current=Math.round(at)
    pos.setValue(reduced?target.current:at)
  }
  const pan=PanResponder.create({
    onMoveShouldSetPanResponderCapture:(_,g)=>Math.abs(g.dx)>5&&Math.abs(g.dx)>Math.abs(g.dy)*1.5,
    onPanResponderGrant:e=>{inFlight.current=true;pos.stopAnimation();track(e.nativeEvent.locationX)},
    onPanResponderMove:e=>track(e.nativeEvent.locationX),
    onPanResponderRelease:()=>{
      glide(target.current)
      onChange(target.current)
      requestAnimationFrame(()=>{inFlight.current=false})
    },
    onPanResponderTerminate:()=>{inFlight.current=false;glide(index)},
  })
  const color=dark&&!scene?'#ffffff':'#080f22'
  const selected=scene?'#102f91':dark?'#131a2d':'#fff'
  const active=scene&&solid?'#dae2ff':scene?'#ffffffa8':solid?(dark?'#f7f8ff':'#12172b'):dark?'#ffffffb5':'#081225bd'
  const shadowText=!scene&&dark?{textShadowRadius:3,textShadowColor:'#0009',textShadowOffset:{width:0,height:1}}:{}
  const content=<View {...light} style={[shadow,{padding:6,width:'100%',borderRadius:corner}]}>
    <Lens {...optics} scene={scene} paper={paper} accent={accent} radius={corner} dark={dark}/>
    <View {...pan.panHandlers} role="tablist" accessibilityLabel="Shortcuts" onLayout={e=>{width.current=e.nativeEvent.layout.width||256}}
      style={[{flexDirection:'row'},web&&({touchAction:'pan-y'} as object)]}>
      <Animated.View pointerEvents="none" style={[s.bubble,{borderRadius:corner-6,width:(100/tools.length+'%') as `${number}%`,
        backgroundColor:active,borderColor:scene||dark?'#ffffffdd':'#ffffff77',
        ...(web?{backgroundImage:'linear-gradient(145deg,#ffffff36,transparent 58%,#ffffff20)',backdropFilter:'blur(3px) saturate(180%)'} as object:{}),
        left:pos.interpolate({inputRange:[0,tools.length],outputRange:['0%','100%']}),
        transform:[{scaleX:reduced?1:pos.interpolate({inputRange:Array.from({length:tools.length*2+1},(_,i)=>i/2),outputRange:Array.from({length:tools.length*2+1},(_,i)=>i%2?1.13:1)})}],
      }]}>
        {web&&scene&&<MovingLens {...optics} count={tools.length} position={pos} paper={paper} dark={dark} accent={accent} radius={corner-7}/>}
      </Animated.View>
      {tools.map((label,i)=><Pressable role="tab" key={i} {...keys(i)}
        ref={node=>{refs.current[i]=node}} tabIndex={i===index?0:-1}
        aria-selected={index===i} accessibilityLabel={label||'Tab '+(i+1)}
        onPress={()=>{if(!inFlight.current)onChange(i)}}
        style={({pressed,hovered}:{pressed:boolean;hovered?:boolean})=>[s.slot,{
          opacity:pressed ? .76 : 1,backgroundColor:hovered&&index!==i?'#ffffff1d':'transparent',
          borderRadius:corner-6,outlineColor:color,outlineOffset:-2,
        },web&&({touchAction:'pan-y'} as object)]}>
        <View pointerEvents="none" style={{alignItems:'center',gap:2,width:'100%'}}>
          <Glyph i={i} color={index===i?selected:color}/>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[s.label,index!==i&&shadowText,{color:index===i?selected:color}]}>{label}</Text>
        </View>
      </Pressable>)}
    </View>
  </View>
  if(!scene)return content
  return <View testID="riff-glass" style={[s.scene,{borderRadius:radius+9}]}>
    <Wallpaper paused={optics.paused} paper={paper} accent={accent} dark={dark}/>{content}
  </View>
}

export function Example(theme:Theme={}) {
  const [index,select]=useState(1)
  return <GlassDock {...theme} scene items={['Home','Sounds','Library','More']} value={index} onChange={select}/>
}

const s=StyleSheet.create({
  scene:{width:'100%',maxWidth:344,alignSelf:'center',height:242,overflow:'hidden',alignItems:'center',justifyContent:'center',padding:14},
  slot:{flex:1,minHeight:56,alignItems:'center',justifyContent:'center'},
  label:{fontSize:11,fontWeight:'600',letterSpacing:-.2,maxWidth:'90%'},
  bubble:{position:'absolute',top:0,bottom:0,borderWidth:1,...(web?{boxShadow:'0 4px 11px #04132747,inset 1px 1px 2px #ffffff5c,inset -1px -2px 3px #ffffff30'}:{})},
})
