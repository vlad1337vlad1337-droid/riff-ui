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

// https://riffui.com/templates/?screen=SupportChat

import { useState } from 'react'
import { ScrollView, Text, View, Pressable } from 'react-native'
import { ChatConversation } from '../native/ChatConversation'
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


const faqs=[
  {question:'When are you open?',match:/hours|open|time|close/i,answer:'We’re open from 9 am to 6 pm, Monday to Friday.'},
  {question:'How much per hour?',match:/price|rate|pricing|cost|much|per hour/i,answer:'Studio A is $75 per hour. Lighting and two backdrops are included.'},
  {question:'What gear is included?',match:/gear|light|backdrop|equipment/i,answer:'Two LED lights, a softbox and black and white backdrops. Bring your own camera.'},
  {question:'How do I book?',match:/book|reserv|availability/i,answer:'Choose a day and your session length. This demo cannot reserve a studio.'}
]
const initial:Array<{id:string;sender:'assistant'|'user';text:string}>=[
  {id:'0',sender:'assistant',text:'Hi! I can help you plan a shoot at Riff Studio.'},
  {id:'1',sender:'user',text:'I need a daylight studio for portraits.'},
  {id:'2',sender:'assistant',text:'Studio A has south-facing windows and space for a team of six. What would you like to know?'}
]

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

// Use the container's width to support split view and resizable desktop windows.
export default function SupportChat({accent='#ff5425',dark=false,radius=16}:Theme) {
  const theme={accent,dark,radius}
  const c=palette(dark,radius)
  const [width,measure]=useState(0)
  const wide=width>=700
  const gap=wide?18:12
  const note={fontSize:14,lineHeight:20,color:c.muted}
  const [messages,update]=useState(initial)
  const [rev,reset]=useState(0)
  function send(text:string){
    const reply=faqs.find(faq=>faq.match.test(text))?.answer??'I can help with hours, prices, equipment and bookings. Try one of the suggested questions.'
    update(list=>[...list,{id:String(list.length),sender:'user',text},{id:String(list.length+1),sender:'assistant',text:reply}])
  }
  return <ScrollView keyboardShouldPersistTaps="handled" onLayout={e=>measure(Math.round(e.nativeEvent.layout.width))}
    style={{width:'100%',flex:1,backgroundColor:c.paper}}
    contentContainerStyle={{alignItems:'center',padding:wide?(width>=950?30:22):14}}>
    <View style={{width:'100%',maxWidth:1180,gap}}>
      <View style={{flexDirection:wide?'row':'column',gap,justifyContent:'space-between',alignItems:wide?'center':'stretch'}}>
        <Title label="Studio support" scope="Studio  /  Messages" dark={dark} accent={accent}/>
        <View style={{alignSelf:wide?'center':'flex-start'}}>
          <Button {...theme} label="Start over" variant="outline" onPress={()=>{update(initial);reset(value=>value+1)}}/>
        </View>
      </View>
      <View style={{gap,flexDirection:wide?'row':'column'}}>
        <View style={[wide&&{flex:1.75},{gap:10}]}>
          <ChatConversation key={rev} {...theme} fit height={wide?287:218} placeholder="Ask a question" messages={messages} onSend={send}/>
          <Text style={{...note,fontSize:13}}>Local replies · Nothing is sent</Text>
        </View>
        <View style={[{gap:12},wide&&{flex:1,minWidth:254}]}>
          <View style={{backgroundColor:'#111114',borderRadius:radius,overflow:'hidden',padding:18,gap:4}}>
            <View style={{position:'absolute',right:-5,top:-10}}><Orbit size={116} color={accent}/></View>
            <Text style={{fontSize:18,color:'#fff',fontWeight:'600',letterSpacing:-.4}}>Studio A</Text>
            <Text style={{...note,color:'#dddde2'}}>Photo &amp; film</Text>
          </View>
          <View style={[c.card,{paddingHorizontal:16,paddingVertical:10}]}>
            <Text style={{fontSize:16,color:c.ink,fontWeight:'600',paddingVertical:12}}>Quick questions</Text>
            {faqs.map(item=><Pressable key={item.question} role="button" onPress={()=>send(item.question)}
              style={({pressed})=>({opacity:pressed?.64:1,minHeight:53,flexDirection:'row',gap:10,alignItems:'center',
                paddingVertical:6,borderTopWidth:1,borderColor:c.edge})}>
              <Text style={{...note,color:c.ink,flex:1}}>{item.question}</Text>
              <View aria-hidden style={{width:8,height:8,marginRight:2,borderRightWidth:1.6,borderTopWidth:1.6,borderColor:c.muted,transform:[{rotate:'45deg'}]}}/>
            </Pressable>)}
          </View>
        </View>
      </View>
    </View>
  </ScrollView>
}
