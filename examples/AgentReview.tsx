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

// https://riffui.com/templates/?screen=AgentReview

import { useState } from 'react'
import { ScrollView, Text, View, Pressable } from 'react-native'
import { ApprovalCard } from '../native/ApprovalCard'
import { ChatMessage } from '../native/ChatMessage'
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


const cards=[
  {title:'Orbit collection',type:'Lookbook',color:'#b9adff'},
  {title:'Drop announcement',type:'Email',color:'#ff976d'},
  {title:'Studio playlist',type:'Cover',color:'#cdf36e'}
]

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
export default function AgentReview({accent='#ff5425',dark=false,radius=16}:Theme) {
  const theme={accent,dark,radius}
  const c=palette(dark,radius)
  const [width,measure]=useState(0)
  const wide=width>=700
  const gap=wide?18:12
  const note={fontSize:14,lineHeight:20,color:c.muted}
  const [decision,decide]=useState<'allow'|'deny'|null>(null)
  const [chosen,select]=useState([true,true,true])
  const count=chosen.filter(Boolean).length
  const moved=decision==='allow'?count:0
  const noteText=decision==='allow'?moved+(moved===1?' card':' cards')+' moved to Review. You can undo this change.'
    :decision==='deny'?'No changes were made. All drafts stayed on the board.'
    :'I found three complete drafts. Which ones should I move to Review?'
  return <ScrollView keyboardShouldPersistTaps="handled" onLayout={e=>measure(Math.round(e.nativeEvent.layout.width))}
    style={{width:'100%',flex:1,backgroundColor:c.paper}}
    contentContainerStyle={{alignItems:'center',padding:wide?(width>=950?30:22):14}}>
    <View style={{width:'100%',maxWidth:1180,gap}}>
      <View style={{flexDirection:wide?'row':'column',gap,justifyContent:'space-between',alignItems:wide?'center':'stretch'}}>
        <Title label="Review changes" scope="Co-pilot  /  Sandbox" dark={dark} accent={accent}/>
        <View style={{flexDirection:'row',gap:8}}>
          {['Draft','Review'].map((name,i)=><View key={name}
            style={[c.card,{flexDirection:'row',gap:8,alignItems:'center',paddingHorizontal:12,paddingVertical:10}]}>
            <View aria-hidden style={{width:8,height:8,borderRadius:4,backgroundColor:i?accent:'#aa96fd'}}/>
            <Text style={{...note,color:c.ink}}>{name}</Text>
            <Text style={{color:c.ink,fontSize:15,fontWeight:'600'}}>{i?moved:3-moved}</Text>
          </View>)}
        </View>
      </View>
      <View style={{flexDirection:wide?'row':'column',gap}}>
        <View style={[wide&&{flex:1.13},{gap}]}>
          <ChatMessage {...theme} fit sender="assistant" author="Studio assistant" text={noteText} time="11:07"/>
          <View style={[c.card,{paddingHorizontal:16,paddingTop:6,paddingBottom:5}]}>
            <Text style={{color:c.ink,fontWeight:'600',fontSize:16,paddingVertical:13}}>Launch board</Text>
            {cards.map((item,i)=><Pressable key={item.title} role="checkbox" aria-checked={chosen[i]}
              disabled={!!decision} onPress={()=>select(old=>old.map((v,j)=>i===j?!v:v))}
              style={({pressed})=>({flexDirection:'row',alignItems:'center',gap:10,minHeight:72,borderTopWidth:1,
                borderColor:c.edge,opacity:pressed?.7:1,paddingVertical:8})}>
              <View style={{backgroundColor:item.color,padding:4,borderRadius:10}}>
                <Print id={[4,3,1][i]}/>
              </View>
              <View style={{flex:1,gap:3}}>
                <Text style={{color:c.ink,fontSize:15,fontWeight:'500'}}>{item.title}</Text>
                <Text style={{color:c.muted,fontSize:13}}>{moved>0&&chosen[i]?'Review':'Draft'} · {item.type}</Text>
              </View>
              {!decision&&<View aria-hidden style={{width:21,height:21,borderRadius:7,alignItems:'center',justifyContent:'center',
                backgroundColor:chosen[i]?c.ink:c.panel,borderWidth:1.5,borderColor:chosen[i]?c.ink:c.muted}}>
                {chosen[i]&&<View style={{width:7,height:11,borderRightWidth:2,borderBottomWidth:2,borderColor:c.panel,transform:[{rotate:'42deg'}],marginBottom:2}}/>}
              </View>}
            </Pressable>)}
          </View>
        </View>
        <View style={[wide&&{flex:1},{gap}]}>
          {count?<ApprovalCard {...theme} fit title={'Move '+count+(count===1?' draft':' drafts')}
            description="Move the selected cards to Review on this local board."
            resource="Studio / Launch" decision={decision} onDecision={decide}/>
          :<View style={[c.card,{padding:18,gap:15}]}>
            <Text style={{...note,color:c.ink}}>Select a draft to request approval.</Text>
            <Button {...theme} label="Select all" variant="outline" onPress={()=>select([true,true,true])}/>
          </View>}
          {decision?<Button {...theme} variant="outline" label={decision==='allow'?'Undo':'Try again'} onPress={()=>decide(null)}/>
            :<Text style={{...note,fontSize:13}}>Local preview · No external access</Text>}
        </View>
      </View>
    </View>
  </ScrollView>
}
