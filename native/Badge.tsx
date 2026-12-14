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

// Category: Display
// https://riffui.com/components/badge/

import { StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

export type BadgeProps = Theme & {
  label: string
  dot?: boolean
}

export function Badge({
  label, dot = true, accent = '#ff5425', dark = false, radius = 14,
}: BadgeProps) {
  return (
    <View style={[styles.badge, { borderRadius: radius, backgroundColor: dark ? '#252528' : '#fff' }]}>
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: accent, opacity: 0.14 }]} />
      {dot && <View style={[styles.dot, { backgroundColor: accent }]} />}
      <Text style={[styles.label, { color: dark ? '#fafafa' : '#171717' }]}>{label}</Text>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return (
    <View style={styles.example}>
      <Badge {...theme} label="In review" />
      <Badge {...theme} label="Published" accent="#14b87c" />
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start', maxWidth: '100%', alignItems: 'center', flexDirection: 'row', gap: 7,
    paddingHorizontal: 11, paddingVertical: 6, overflow: 'hidden',
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontSize: 13, fontWeight: '600', letterSpacing: -0.15, flexShrink: 1 },
  example: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
})
