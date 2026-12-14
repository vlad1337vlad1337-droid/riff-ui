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
// https://riffui.com/components/separator/

import { Text, StyleSheet, View } from 'react-native'
type Theme = { accent?: string; dark?: boolean; radius?: number }

export type SeparatorProps = Theme & {
  label?: string
}

export function Separator({ label, accent = '#ff5425', dark = false, radius = 14 }: SeparatorProps) {
  const muted = dark ? '#bcbcc2' : '#626269'
  const line = dark ? '#404046' : '#e5e5e9'
  return <View style={[s.row,{width:'100%'}]}>
    <View style={{flex:1,height:1,backgroundColor:line}}/>
    {label?<><View style={[s.dot,{backgroundColor:accent,borderRadius:Math.min(radius,4)}]}/><Text style={[s.meta,{color:muted,flexShrink:1}]}>{label}</Text>
    <View style={{flex:1,height:1,backgroundColor:line}}/></>:null}
  </View>
}

export function Example(theme:Theme={}) {
  return <View style={{width:'100%',maxWidth:272,gap:16}}>
    <Separator {...theme} label="New messages"/>
    <Separator {...theme}/>
  </View>
}

const s = StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',gap:10},
  meta:{fontSize:12,lineHeight:17,fontWeight:'500'},
  dot:{width:8,height:8,borderRadius:4},
})
