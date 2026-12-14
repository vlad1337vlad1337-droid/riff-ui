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
// https://riffui.com/components/surface/

import React from 'react'
import { Text, StyleSheet, View } from 'react-native'
type Theme = { accent?: string; dark?: boolean; radius?: number }

export type SurfaceProps = Theme & {
  tone?: 'plain' | 'muted' | 'tint'
  children: React.ReactNode
}

export function Surface({ children,tone='tint', accent = '#ff5425', dark = false, radius = 14 }: SurfaceProps) {
  const surface = dark ? '#202023' : '#fff'
  const soft = dark ? '#303036' : '#f3f3f5'
  const line = dark ? '#404046' : '#e5e5e9'
  const panel = { backgroundColor: surface, borderColor: line, borderRadius: radius }
  return <View style={[s.card,panel,{overflow:'hidden',backgroundColor:tone==='muted'?soft:surface}]}>
    {tone==='tint'&&<View aria-hidden style={[StyleSheet.absoluteFill,{opacity:dark?.17:.09,backgroundColor:accent}]}/>}
    {children}
  </View>
}

export function Example(theme:Theme={}) {
  return <Surface {...theme}>
    <Text style={{fontWeight:'700',fontSize:17,color:theme.dark?'#fff':'#111'}}>Listening room</Text>
    <Surface {...theme} tone="plain">
      <Text style={{fontSize:14,color:theme.dark?'#fff':'#111'}}>Studio 2 · 08:45</Text>
    </Surface>
  </Surface>
}

const s = StyleSheet.create({
  card:{width:'100%',maxWidth:312,alignSelf:'center',borderWidth:1,padding:16,gap:12},
})
