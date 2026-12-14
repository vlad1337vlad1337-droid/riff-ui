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

// https://riffui.com/templates/?screen=StudioMail

import { useState } from 'react'
import { ScrollView, Text, View, Image, TextInput, Pressable } from 'react-native'
import { ChatListView, examplePortrait } from '../native/ChatListView'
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


const mail=[
  {id:'1',title:'Anna Cole',preview:'Cover proofs',time:'10:32',photo:examplePortrait(0),
    body:'Three directions for the Orbit sleeve. Which cover should we send to print?'},
  {id:'2',title:'Alex Lee',preview:'Studio B booking',time:'09:16',photo:examplePortrait(1),
    body:'The lights arrive at 10. Let’s check the first frame before the team joins at 11.'},
  {id:'3',title:'Noah Bell',preview:'The print run',time:'Fri',photo:examplePortrait(2),
    body:'The matte proof looks great. Please confirm the final number of copies by Friday.'},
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
export default function StudioMail({accent='#ff5425',dark=false,radius=16}:Theme) {
  const theme={accent,dark,radius}
  const c=palette(dark,radius)
  const [width,measure]=useState(0)
  const wide=width>=700
  const gap=wide?18:12
  const note={fontSize:14,lineHeight:20,color:c.muted}
  const [active,open]=useState('1')
  const [archived,archive]=useState<string[]>([])
  const [unread,mark]=useState(['2','3'])
  const [writing,compose]=useState(false)
  const [drafts,write]=useState<Record<string,string>>({})
  const [replies,save]=useState<Record<string,string>>({})
  const [proof,pick]=useState(0)
  const list=mail.filter(m=>!archived.includes(m.id)).map(m=>({...m,unread:unread.includes(m.id)}))
  const selected=mail.find(m=>m.id===active)
  function read(id:string){
    open(id)
    compose(false)
    pick(0)
    mark(ids=>ids.filter(i=>i!==id))
  }
  function file(){
    const next=list.find(m=>m.id!==active)
    archive([...archived,active])
    read(next?.id||'')
  }
  function send(){
    const text=drafts[active]?.trim()
    if(!text)return
    save(prev=>({...prev,[active]:text}))
    write(prev=>({...prev,[active]:''}))
    compose(false)
  }
  return <ScrollView keyboardShouldPersistTaps="handled" onLayout={e=>measure(Math.round(e.nativeEvent.layout.width))}
    style={{width:'100%',flex:1,backgroundColor:c.paper}}
    contentContainerStyle={{alignItems:'center',padding:wide?(width>=950?30:22):14}}>
    <View style={{width:'100%',maxWidth:1180,gap}}>
      <View style={{flexDirection:wide?'row':'column',gap,justifyContent:'space-between',alignItems:wide?'center':'stretch'}}>
        <Title label="Inbox" scope="Studio Mail" dark={dark} accent={accent}/>
        <View style={{alignSelf:wide?'center':'flex-start'}}>
          {archived.length?<Button {...theme} label={'Restore all · '+archived.length} variant="outline" onPress={()=>{archive([]);read('1')}}/>
            :<Text style={note}>{list.length} messages · {unread.length} unread</Text>}
        </View>
      </View>
      {selected?<View style={{flexDirection:wide?'row':'column',gap}}>
        <View style={wide?{width:'34%',minWidth:262}:undefined}>
          <ChatListView {...theme} fit items={list} value={active} onChange={read}/>
        </View>
        <View style={[c.card,{padding:wide?22:14,gap:16},wide&&{flex:1}]}>
          <Text style={{color:c.ink,fontSize:23,letterSpacing:-.7,fontWeight:'600'}}>{selected.preview}</Text>
          <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
            {selected.photo&&<Image source={{uri:selected.photo}} style={{width:38,height:38,borderRadius:19}}/>}
            <View style={{flex:1,gap:2}}>
              <Text style={{color:c.ink,fontSize:15,fontWeight:'600'}}>{selected.title}</Text>
              <Text style={{...note,fontSize:13}}>To me</Text>
            </View>
            <Text style={{...note,fontSize:13}}>{selected.time}</Text>
          </View>
          <Text selectable style={{fontSize:15,lineHeight:22,color:c.ink}}>{selected.body}</Text>
          {active==='1'&&<View style={{gap:8}}>
            <View role="radiogroup" accessibilityLabel="Choose a cover" style={{flexDirection:'row',gap:7}}>
              {['#b9adff','#ff976d','#cdf36e'].map((color,i)=>
                <Pressable key={color} role="radio" aria-checked={proof===i} accessibilityLabel={'Cover '+(i+1)}
                  onPress={()=>{pick(i);if(writing&&/^I like cover 0[123][.]$/.test(drafts[active]))write(prev=>({...prev,[active]:'I like cover 0'+(i+1)+'.'}))}} style={({pressed})=>({flex:1,padding:3,borderRadius:13,borderWidth:2,
                    borderColor:proof===i?c.ink:'transparent',opacity:pressed?.82:1})}>
                  <View style={{backgroundColor:color,height:wide?112:70,borderRadius:8,overflow:'hidden',alignItems:'center',justifyContent:'center'}}>
                    <View style={{transform:[{rotate:(i*58)+'deg'},{scale:i===2?1.4:1}]}}>
                      <Orbit size={wide?114:69} color="#18181c" variant={i}/>
                    </View>
                  </View>
                </Pressable>)}
            </View>
            <Text style={{...note,fontSize:13}}>Cover 0{proof+1} · {['Iris','Apricot','Lime'][proof]}</Text>
          </View>}
          {!!replies[active]&&<Text style={{...note,color:c.ink,borderTopWidth:1,borderColor:c.edge,paddingTop:12}}>You · {replies[active]}</Text>}
          {writing&&<View style={{gap:6}}>
            <TextInput multiline accessibilityLabel="Reply" value={drafts[active]||''}
              onChangeText={value=>write(prev=>({...prev,[active]:value}))}
              placeholder="Your reply" placeholderTextColor={c.muted} maxLength={400}
              style={{color:c.ink,padding:12,minHeight:84,fontSize:16,borderWidth:1,borderColor:c.muted,borderRadius:12}}/>
            <Text style={{...note,fontSize:13}}>Preview only · No email will be sent</Text>
          </View>}
          <View style={{flexDirection:width>390?'row':'column',gap:9,marginTop:4}}>
            {writing?<><Button {...theme} disabled={!drafts[active]?.trim()} label="Add reply" onPress={send}/>
              <Button {...theme} label="Cancel" variant="outline" onPress={()=>compose(false)}/></>:<>
              <Button {...theme} label="Reply" onPress={()=>{
                if(!drafts[active]&&active==='1')write(prev=>({...prev,[active]:'I like cover 0'+(proof+1)+'.'}))
                compose(true)
              }}/>
              <Button {...theme} label="Archive" variant="outline" onPress={file}/></>}
          </View>
        </View>
      </View>:<View style={[c.card,{padding:38,alignItems:'center',gap:14}]}>
        <Orbit size={96} color={accent}/>
        <Text style={{fontSize:22,fontWeight:'600',color:c.ink}}>Inbox zero</Text>
      </View>}
    </View>
  </ScrollView>
}
