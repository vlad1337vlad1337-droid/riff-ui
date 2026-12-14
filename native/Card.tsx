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

// Category: Layout
// https://riffui.com/components/card/

import React, { useState } from 'react'
import { Pressable, Text, StyleSheet, View } from 'react-native'
type Theme = { accent?: string; dark?: boolean; radius?: number }

export type CardProps = Theme & {
  title: string
  children: React.ReactNode
  action?: string
  onAction?: ()=>void
}

function tap(pressed:boolean) {return {opacity: pressed ? .76 : 1}}

export function Card({ title,children,action,onAction, accent = '#ff5425', dark = false, radius = 14 }: CardProps) {
  const ink = dark ? '#fafafa' : '#17171a'
  const surface = dark ? '#202023' : '#fff'
  const line = dark ? '#404046' : '#e5e5e9'
  const panel = { backgroundColor: surface, borderColor: line, borderRadius: radius }
  return <View style={[s.card,panel]}>
    <View style={s.row}><View style={[s.dot,{backgroundColor:accent}]}/><Text style={[s.title,{color:ink}]}>{title}</Text></View>
    {children}
    {action&&onAction?<Pressable role="button" onPress={onAction} style={({pressed})=>[s.action,{backgroundColor:ink,borderRadius:Math.min(radius,18)},tap(pressed)]}>
      <Text style={[s.text,{color:surface,fontWeight:'600'}]}>{action}</Text>
    </Pressable>:null}
  </View>
}

export function Example(theme:Theme={}) {
  const [saved,setSaved]=useState(false)
  return <Card {...theme} title="Studio session" action={saved?'Remove reminder':'Remind me'} onAction={()=>setSaved(!saved)}>
    <Text style={{color:theme.dark?'#dadade':'#545458',fontSize:15,fontWeight:'700'}}>Friday · 18:30 · Berlin</Text>
  </Card>
}

const s = StyleSheet.create({
  card:{width:'100%',maxWidth:312,alignSelf:'center',borderWidth:1,padding:16,gap:12},
  row:{flexDirection:'row',alignItems:'center',gap:10},
  title:{fontSize:16,fontWeight:'600',letterSpacing:-.42,flexShrink:1},
  text:{fontSize:14,lineHeight:21,letterSpacing:-.15},
  action:{minHeight:44,justifyContent:'center',alignItems:'center',paddingHorizontal:12},
  dot:{width:8,height:8,borderRadius:4},
})
