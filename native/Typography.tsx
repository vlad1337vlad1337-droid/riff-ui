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
// https://riffui.com/components/typography/

import React from 'react'
import { Platform, Text, StyleSheet, View } from 'react-native'
type Theme = { accent?: string; dark?: boolean; radius?: number }

export type TypographyProps = Theme & {
  children: React.ReactNode
  variant?: 'display' | 'body' | 'caption'
  highlight?: boolean
}

export function Typography({ children,variant='body',highlight=false, accent = '#ff5425', dark = false, radius = 14 }: TypographyProps) {
  const ink = dark ? '#fafafa' : '#17171a'
  const muted = dark ? '#bcbcc2' : '#626269'
  const display=variant==='display'
  return <View style={s.row}>
    {highlight&&<View style={{backgroundColor:accent,width:4,height:display?24:12,borderRadius:radius}}/>}
    <Text accessibilityRole={display && Platform.OS!=='web'?'header':undefined}
      style={[{flexShrink:1},variant==='caption'?s.meta:display?s.title:s.text,{color:variant==='caption'?muted:ink},display&&{fontSize:30,letterSpacing:-1.3,fontWeight:'700'}]}>{children}</Text>
  </View>
}

export function Example(theme:Theme={}) {
  return <View style={{width:'100%',maxWidth:260,gap:8}}>
    <Typography {...theme} variant="caption" highlight>RIFF STUDIO</Typography>
    <Typography {...theme} variant="display">Sound in motion</Typography>
    <Typography {...theme}>A short note about rhythm, space and the details in between.</Typography>
  </View>
}

const s = StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',gap:10},
  title:{fontSize:16,fontWeight:'600',letterSpacing:-.42,flexShrink:1},
  text:{fontSize:14,lineHeight:21,letterSpacing:-.15},
  meta:{fontSize:12,lineHeight:17,fontWeight:'500'},
})
