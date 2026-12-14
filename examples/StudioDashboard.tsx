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

// https://riffui.com/templates/?screen=StudioDashboard

import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { KPIGroup } from '../native/KPIGroup'
import { SegmentedControl } from '../native/SegmentedControl'
import { AreaChart } from '../native/AreaChart'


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


// Use the container's width to support split view and resizable desktop windows.
export default function StudioDashboard({accent='#ff5425',dark=false,radius=16}:Theme) {
  const theme={accent,dark,radius}
  const c=palette(dark,radius)
  const [width,measure]=useState(0)
  const wide=width>=700
  const gap=wide?18:12
  const note={fontSize:14,lineHeight:20,color:c.muted}
  const [range,choose]=useState('Week')
  const [selected,select]=useState(0)
  const [point,inspect]=useState(6)
  const week=range==='Week'
  const labels=week?['Mon','Tue','Wed','Thu','Fri','Sat','Sun']:['Jan','Feb','Mar','Apr','May','Jun','Jul']
  const values=week
    ?[[740,830,656,912,1090,835,1250],[37,29,45,51,43,59,68],[4,2,4,3,6,3,2]]
    :[[24560,18230,26614,30982,26640,37319,33849],[710,585,834,1076,964,1257,1442],[12,19,24,17,21,31,23]]
  const metrics=['Visits','Orders','Returns'].map((label,i)=>{
    const total=values[i].reduce((a,b)=>a+b,0)
    return {label,values:values[i],summary:total.toLocaleString('en-US')}
  })
  const line=metrics[selected]
  const data=labels.map((label,i)=>({label,value:line.values[i]}))
  const count=line.values[point]
  const direct=Math.round(count*(.32+.027*point)), search=Math.round(count*(.39-.015*point))
  const social=Math.round((count-direct-search)*.64)
  const sources=[direct,search,social,count-direct-search-social]
  const cumulative=sources.map((_,i)=>Math.round(sources.slice(0,i+1).reduce((a,b)=>a+b,0)/count*100))
  const colors=[accent,'#a793f6','#bada61','#79aff4']
  return <ScrollView keyboardShouldPersistTaps="handled" onLayout={e=>measure(Math.round(e.nativeEvent.layout.width))}
    style={{width:'100%',flex:1,backgroundColor:c.paper}}
    contentContainerStyle={{alignItems:'center',padding:wide?(width>=950?30:22):14}}>
    <View style={{width:'100%',maxWidth:1180,gap}}>
      <View style={{flexDirection:wide?'row':'column',gap,justifyContent:'space-between',alignItems:wide?'center':'stretch'}}>
        <Title label="Overview" scope="Riff Studio" dark={dark} accent={accent}/>
        <View style={{width:wide?222:'100%'}}>
          <SegmentedControl {...theme} label="Reporting period" options={['Week','Year']} value={range} onChange={choose}/>
        </View>
      </View>
      <KPIGroup {...theme} summary metrics={metrics} selected={selected} onSelect={select}/>
      <View style={{flexDirection:wide?'row':'column',gap}}>
        <View style={wide?{flex:1.9}:undefined}>
          <AreaChart {...theme} fit title={line.label} data={data} plotHeight={wide?164:112} selected={point} onSelect={inspect}/>
        </View>
        <View style={[c.card,{padding:wide?20:16,gap:16,justifyContent:'space-between'},wide&&{flex:1,minWidth:240}]}>
          <View style={{gap:4}}>
            <Text style={{color:c.ink,fontSize:17,fontWeight:'600',letterSpacing:-.4}}>By channel</Text>
            <Text style={note}>{labels[point]} · {count} {line.label.toLowerCase()}</Text>
          </View>
          <View aria-hidden style={{flexDirection:'row',gap:3,borderRadius:5,overflow:'hidden'}}>
            {sources.map((v,i)=>v>0?<View key={i} style={{backgroundColor:colors[i],flex:v,height:14}}/>:null)}
          </View>
          {['Direct','Search','Social','Referral'].map((label,i)=><View key={label} style={{flexDirection:'row',alignItems:'center',gap:8}}>
            <View aria-hidden style={{width:9,height:9,borderRadius:3,backgroundColor:colors[i]}}/>
            <Text style={{...note,color:c.ink,flex:1}}>{label}</Text>
            <Text style={{...note,color:c.ink,fontWeight:'600',fontVariant:['tabular-nums']}}>{sources[i].toLocaleString('en-US')}</Text>
            <Text style={{...note,textAlign:'right',width:41,fontVariant:['tabular-nums']}}>{cumulative[i]-(cumulative[i-1]??0)}%</Text>
          </View>)}
        </View>
      </View>
    </View>
  </ScrollView>
}
