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

// https://riffui.com/templates/?screen=PipelineScreen

import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { Kanban } from '../native/Kanban'
import { Button } from '../native/Button'


type Theme = { accent?:string; dark?:boolean; radius?:number }

function palette(dark:boolean, radius:number) {
  return {
    ink:dark?'#fafafa':'#19191c', muted:dark?'#bcbcc2':'#606068',
    paper:dark?'#161618':'#f6f6f8', panel:dark?'#202022':'#fff', edge:dark?'#3d3d40':'#e8e8eb',
    card:{backgroundColor:dark?'#202022':'#fff',borderColor:dark?'#3d3d40':'#e8e8eb',borderRadius:radius,borderWidth:1}
  }
}

function Title({label,scope,dark,accent}:{label:string;scope:string;dark:boolean;accent:string}){
  const c=palette(dark,0)
  return <View style={{gap:7,flexShrink:1}}>
    <View style={{flexDirection:'row',gap:8,alignItems:'center'}}>
      <View aria-hidden style={{flexDirection:'row',gap:1.6,transform:[{skewX:'-18deg'}],marginLeft:2}}>
        {[10,15,10].map((height,i)=><View key={i} style={{width:3.5,borderRadius:2,marginTop:i===0?5:0,height,backgroundColor:accent}}/>)}
      </View>
      <Text style={{color:c.muted,fontSize:13,fontWeight:'500'}}>{scope}</Text>
    </View>
    <Text role="heading" aria-level={2} style={{color:c.ink,fontWeight:'700',fontSize:29,lineHeight:34,letterSpacing:-1.25}}>{label}</Text>
  </View>
}


const clients=[
  ['Forma','Art direction',920,0,'#ff976d'],
  ['Olio','E-commerce',525,0,'#b9adff'],
  ['Alto','Motion design',740,1,'#c6e86b'],
  ['Folio','Photography',625,1,'#83c3fa'],
  ['Moss','Lettering',290,2,'#83c3fa'],
  ['Arco','Icons',190,2,'#ff976d']
] as const
const original=clients.map(([company,service,price,lane,color],i)=>({
  id:String(i),title:company+' '+service+' $'+price,company,service,price,lane:Number(lane),color
}))

// An optical print built with native views, without image or SVG dependencies.
function Orbit({size,color,variant=0}:{size:number;color:string;variant?:number}){
  const n=size>110?21:size>48?15:9
  return <View aria-hidden pointerEvents="none" style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
    {Array.from({length:n},(_,i)=>{
      const t=i/(n-1)
      return <View key={i} style={{
        position:'absolute',width:size*(.58-.18*t),height:size*(.89-.32*t),borderRadius:size,
        borderWidth:Math.max(1,size*.0115),borderColor:color,
        transform:[{rotate:(t*145-45+variant*24)+'deg'},{translateY:size*(t-.5)*.24},{skewX:(-26+variant*15)+'deg'}]
      }}/>
    })}
  </View>
}

// Small-format Orbit prints use fewer strokes so their shapes stay distinct.
function Print({id}:{id:number}){
  const tone='#17171b'
  const center={alignItems:'center' as const,justifyContent:'center' as const}
  const outline={borderWidth:1.55,borderRadius:18,borderColor:tone}
  const kind=id%6
  return <View aria-hidden pointerEvents="none" style={{width:32,height:32,...center}}>
    {kind===0&&[4,11,18,25].map(n=><View key={n} style={{
      ...outline,position:'absolute',width:n,height:24,transform:[{rotate:'30deg'}]
    }}/>)}
    {kind===1&&[0,1,2,3,4].map(i=><View key={i} style={{
      ...outline,position:'absolute',width:21-i*3,height:21-i*3,transform:[{translateX:i-2},{translateY:2-i}]
    }}/>)}
    {kind===2&&[0,1,2,3].map(i=><View key={i} style={{
      ...outline,position:'absolute',width:11,height:26,transform:[{rotate:(i*45)+'deg'}]
    }}/>)}
    {kind===3&&<View style={{flexDirection:'row',gap:2,transform:[{skewX:'-18deg'}]}}>
      {[15,20,20,15].map((height,i)=><View key={i} style={{width:3,height,borderRadius:3,marginTop:i<2?22-height:0,backgroundColor:tone}}/>)}
    </View>}
    {kind===4&&[0,1,2,3].map(i=><View key={i} style={{
      ...outline,position:'absolute',width:11,height:19,borderRadius:6,transform:[{rotate:'44deg'},{translateX:i*3.2-4.8}]
    }}/>)}
    {kind===5&&[0,1,2,3].map(i=><View key={i} style={{
      ...outline,position:'absolute',width:20,height:20,borderRadius:5,transform:[{rotate:(i*2-3)*9+'deg'}]
    }}/>)}
  </View>
}

// Use the container's width to support split view and resizable desktop windows.
export default function PipelineScreen({accent='#ff5425',dark=false,radius=16}:Theme) {
  const theme={accent,dark,radius}
  const c=palette(dark,radius)
  const [width,measure]=useState(0)
  const wide=width>=700
  const gap=wide?18:12
  const note={fontSize:14,lineHeight:20,color:c.muted}
  const [tasks,set]=useState(original)
  const [rev,reset]=useState(0)
  const revenue=tasks.reduce((total,t)=>t.lane===2?total+t.price:total,0)
  const openValue=tasks.reduce((total,t)=>t.lane!==2?total+t.price:total,0)
  function restart(){set(original);reset(x=>x+1)}
  return <ScrollView keyboardShouldPersistTaps="handled" onLayout={e=>measure(Math.round(e.nativeEvent.layout.width))}
    style={{width:'100%',flex:1,backgroundColor:c.paper}}
    contentContainerStyle={{alignItems:'center',padding:wide?(width>=950?30:22):14}}>
    <View style={{width:'100%',maxWidth:1180,gap}}>
      <View style={{flexDirection:wide?'row':'column',gap,justifyContent:'space-between',alignItems:wide?'center':'stretch'}}>
        <Title label="Sales pipeline" scope="Studio  /  Clients" dark={dark} accent={accent}/>
        <View style={{alignSelf:wide?'center':'flex-start'}}>
          <Button {...theme} label="Reset pipeline" variant="outline" onPress={restart}/>
        </View>
      </View>
      <View style={{flexDirection:'row',alignItems:'center',gap:18,backgroundColor:'#111114',borderRadius:radius,padding:wide?18:14,overflow:'hidden'}}>
        {wide&&<View aria-hidden style={{position:'absolute',right:6,top:-36,flexDirection:'row'}}>
          <Orbit size={164} color={accent} variant={1}/>
        </View>}
        {['Won this week','Open deals'].map((title,i)=><View key={title} style={{gap:4,minWidth:wide?156:90}}>
          <Text style={{color:'#d2d2db',fontSize:13}}>{title}</Text>
          <Text accessibilityLiveRegion="polite" style={{color:'#fff',fontSize:wide?30:24,fontWeight:'700',letterSpacing:-1}}>
            ${i?openValue:revenue}
          </Text>
        </View>)}
      </View>
      <Kanban key={rev} {...theme} fit columns={wide} lanes={['Lead','Call','Won']} tasks={tasks}
        onMove={(id,lane)=>set(list=>list.map(t=>t.id===id?{...t,lane}:t))}
        renderTask={task=>{
          const item=original.find(x=>x.id===task.id)!
          return <View style={[c.card,{flex:1,gap:12,padding:wide?16:12}]}>
            <View style={{flexDirection:'row',gap:10,alignItems:'center'}}>
              <View style={{backgroundColor:item.color,padding:4,borderRadius:10}}>
                <Print id={Number(task.id)}/>
              </View>
              <View style={{flex:1,gap:3}}>
                <Text style={{color:c.ink,fontWeight:'600',fontSize:16,letterSpacing:-.35}}>{item.company} </Text>
                <Text style={{color:c.muted,fontSize:13}}>{item.service} </Text>
              </View>
            </View>
            <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8}}>
              <Text style={{color:c.ink,fontWeight:'600',fontSize:18,letterSpacing:-.35}}>${item.price}</Text>
              <View aria-hidden style={{flexDirection:'row',gap:3}}>
                {[1,2,3].map(i=><View key={i} style={{width:4,height:4,backgroundColor:c.muted,borderRadius:2}}/>)}
              </View>
            </View>
          </View>
        }}/>
      <Text style={{...note,fontSize:13}}>Select a deal to move it to another stage.</Text>
    </View>
  </ScrollView>
}
