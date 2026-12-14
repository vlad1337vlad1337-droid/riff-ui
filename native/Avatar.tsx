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
// https://riffui.com/components/avatar/

import { useState } from 'react'
import { Platform, Image, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

export type AvatarProps = Theme & {
  name: string
  uri?: string
  size?: number
  online?: boolean
}

export function Avatar({
  name, uri, size = 52, online = false, accent = '#ff5425', dark = false,
}: AvatarProps) {
  const [failedUri, setFailedUri] = useState<string>()
  const parts = name.trim().split(/\s+/)
  const initials = [parts[0], parts.length > 1 ? parts[parts.length - 1] : '']
    .map(word => Array.from(word ?? '')[0]).join('').toUpperCase()
  const shape = { width: size, height: size, borderRadius: size / 2 }
  const dot = size * 0.28
  return (
    <View
      accessible
      role="img"
      accessibilityLabel={online ? name + ', online' : name}
      style={[styles.avatar, shape, { backgroundColor: dark ? '#343437' : '#f5f5f5' }]}
    >
      <View style={[shape, styles.tint, { backgroundColor: accent }]} />
      {uri && failedUri !== uri
        ? <Image defaultSource={Platform.OS==='web'?{uri}:undefined} source={{ uri }} style={shape} onError={() => setFailedUri(uri)} />
        : <Text style={[styles.initials, {
            fontSize: size * 0.35, color: dark ? '#fafafa' : '#171717',
          }]}>{initials || '?'}</Text>}
      {online && <View style={[styles.dot, {
        width: dot, height: dot, borderRadius: dot / 2, borderColor: dark ? '#171717' : '#fff',
      }]} />}
    </View>
  )
}

export function Example({ photos = previewPhotos, ...theme }: Theme & {photos?: string[]} = {}) {
  return (
    <View style={styles.example}>
      <Avatar {...theme} name="Alex Lin" size={52} uri={photos[0]} />
      <Avatar {...theme} name="Anna Cole" size={68} uri={photos[1]} online />
      <Avatar {...theme} name="Noah King" size={52} uri={photos[2]} />
    </View>
  )
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center' },
  tint: { position: 'absolute', opacity: 0.19 },
  initials: { fontWeight: '600', letterSpacing: -0.6 },
  dot: { position: 'absolute', right: 0, bottom: 0, borderWidth: 2.5, backgroundColor: '#16b777' },
  example: { flexDirection: 'row', alignItems: 'center', gap: 12 },
})

// Optional image URIs in demo order. Empty by default for a portable example.
const previewPhotos: string[] = []
