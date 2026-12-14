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

// https://riffui.com/templates/?screen=LedgerScreen

import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { SegmentedControl } from '../native/SegmentedControl'
import { BarChart } from '../native/BarChart'
import { Checkbox } from '../native/Checkbox'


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


type Entry = {name:string;day:number;amount:number;group:number;pending?:boolean}
const debits:Entry[]=[
  {name:'Workspace',day:23,amount:110,group:0},{name:'Internet',day:14,amount:60,group:0},
  {name:'Electricity',day:8,amount:150,group:0},{name:'Rent',day:1,amount:1300,group:0},
  {name:'August pass',day:30,amount:480,group:1,pending:true},
  {name:'Rail tickets',day:15,amount:320,group:1},{name:'Metro pass',day:3,amount:150,group:1},
  {name:'Local market',day:22,amount:312,group:2},{name:'Coffee club',day:14,amount:198,group:2},{name:'Corner Deli',day:3,amount:100,group:2}
]
const credits:Entry[]=[
  {name:'Riff Studio',day:28,amount:1875,group:0},{name:'Riff Studio',day:12,amount:1875,group:0},
  {name:'Type license',day:26,amount:500,group:1},{name:'Stock prints',day:12,amount:380,group:1},
  {name:'Commission',day:31,amount:475,group:2,pending:true},
  {name:'Rebate',day:8,amount:195,group:2},{name:'Cashback',day:3,amount:80,group:2}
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
export default function LedgerScreen({accent='#ff5425',dark=false,radius=16}:Theme) {
  const theme={accent,dark,radius}
  const c=palette(dark,radius)
  const [width,measure]=useState(0)
  const wide=width>=700
  const gap=wide?18:12
  const note={fontSize:14,lineHeight:20,color:c.muted}
  const [mode,pick]=useState('Expenses')
  const [pending,toggle]=useState(false)
  const [selected,inspect]=useState(0)
  const income=mode==='Income'
  const entries=(income?credits:debits).filter(item=>pending||!item.pending)
  const labels=income?['Salary','Royalties','Other']:['Home','Travel','Food']
  const data=labels.map((label,i)=>({label,value:entries.filter(item=>item.group===i).reduce((a,b)=>a+b.amount,0)}))
  const total=entries.reduce((sum,item)=>sum+item.amount,0)
  const rows=entries.filter(item=>item.group===selected)
  const money=(n:number)=>'$'+n.toLocaleString('en-US')
  const artSize=width>900?172:wide?130:108
  return <ScrollView keyboardShouldPersistTaps="handled" onLayout={e=>measure(Math.round(e.nativeEvent.layout.width))}
    style={{width:'100%',flex:1,backgroundColor:c.paper}}
    contentContainerStyle={{alignItems:'center',padding:wide?(width>=950?30:22):14}}>
    <View style={{width:'100%',maxWidth:1180,gap}}>
      <View style={{flexDirection:wide?'row':'column',gap,justifyContent:'space-between',alignItems:wide?'center':'stretch'}}>
        <Title label="Cash flow" scope="Personal  /  August" dark={dark} accent={accent}/>
        <View style={{width:wide?260:'100%'}}>
          <SegmentedControl {...theme} label="Cash flow" options={['Expenses','Income']} value={mode} onChange={next=>{pick(next);inspect(0)}}/>
        </View>
      </View>
      <View style={{flexDirection:wide?'row':'column',gap}}>
        <View style={[wide&&{flex:1}, {gap}]}>
          <View style={{backgroundColor:'#111114',borderRadius:radius,overflow:'hidden',padding:wide?22:16,minHeight:wide?182:132,gap:10,justifyContent:'center'}}>
            <View style={{position:'absolute',right:wide?2:-4,top:wide?4:-5}}>
              <Orbit size={artSize} color={accent} variant={income?2:0}/>
            </View>
            <Text style={{...note,color:'#dddde2'}}>{mode} · USD</Text>
            <Text accessibilityLiveRegion="polite" style={{fontWeight:'700',color:'#fff',fontSize:wide?42:32,letterSpacing:-1.6}}>{money(total)}</Text>
            <Text style={{...note,color:'#dddde2',fontSize:13}}>{entries.length} transactions</Text>
          </View>
          <BarChart {...theme} fit data={data} title="Categories" unit="$" selected={selected} onSelect={inspect}/>
        </View>
        <View style={[c.card,wide&&{flex:1.04},{padding:wide?22:16,gap:12}]}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12}}>
            <Text style={{fontSize:21,fontWeight:'600',letterSpacing:-.6,color:c.ink,flexShrink:1}}>{labels[selected]}</Text>
            <Text style={{fontSize:18,fontWeight:'600',letterSpacing:-.4,color:c.ink}}>{money(data[selected].value)}</Text>
          </View>
          {rows.map(item=><View key={item.name+item.day} style={{flexDirection:'row',gap:12,alignItems:'center',minHeight:61,borderTopWidth:1,borderColor:c.edge,paddingTop:10}}>
            <View style={{backgroundColor:['#b9adff','#c6e86b','#ff976d','#83c3fa'][item.day%4],padding:4,borderRadius:12}}>
              <Print id={item.day}/>
            </View>
            <View style={{flex:1,gap:4}}>
              <Text style={{fontSize:15,color:c.ink,fontWeight:'500'}}>{item.name}</Text>
              <Text style={{fontSize:13,color:c.muted}}>{'Aug '+item.day}{item.pending?' · Pending':''}</Text>
            </View>
            <Text style={{fontSize:14,color:c.ink,fontWeight:'600',fontVariant:['tabular-nums']}}>{income?'+':'−'}{money(item.amount)}</Text>
          </View>)}
          <View style={{flexGrow:1,justifyContent:'flex-end'}}>
            <View style={{borderTopWidth:1,borderColor:c.edge,paddingTop:8,alignItems:'flex-start'}}>
              <Checkbox {...theme} label="Include pending" checked={pending} onChange={yes=>{toggle(yes);if(yes)inspect(income?2:1)}}/>
            </View>
          </View>
        </View>
      </View>
    </View>
  </ScrollView>
}
