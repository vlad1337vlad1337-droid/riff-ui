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

// Category: Identity
// https://riffui.com/components/google-play-button/

import type { ImageProps } from 'react-native'
import { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

export type GooglePlayButtonProps = Theme & {
  title: string
  items: readonly string[]
  onPress?: (platform: string) => void
  hint: string
}

export function GooglePlayButton({
  title, items, onPress, hint,
  dark = false, accent = '#ff5425', radius = 14,
}: GooglePlayButtonProps) {
  const ink = dark ? '#fbfaf9' : '#18181d'
  const muted = dark ? '#c1c1c8' : '#54545f'
  const well = dark ? '#303037' : '#f2f2f5'
  const [device, setDevice] = useState(0)
  const [picked, setPicked] = useState(false)
  const active = device < items.length ? device : 0
  const official = title === 'Google Play'

  return (
    <View style={{ width: '100%', maxWidth: 288, alignSelf: 'center', alignItems: 'center' }}>
      <View style={{ width: '100%', flexDirection: 'row', padding: 3, backgroundColor: well, borderRadius: radius }}>
        {items.map((item, index) => {
          const selected = index === active
          return (
            <Pressable key={index} role="button" aria-pressed={selected}
              onPress={() => { setDevice(index); setPicked(false) }}
              style={({ pressed }) => ({
                flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center',
                borderRadius: Math.max(0, radius - 3), opacity: pressed ? .75 : 1,
                backgroundColor: selected ? (dark ? '#505059' : '#ffffff') : 'transparent',
              })}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: selected ? ink : muted, fontSize: 13, fontWeight: '600' }}>
                {item}
              </Text>
            </Pressable>
          )
        })}
      </View>
      <Pressable role="button" disabled={!items.length}
        accessibilityLabel={official ? 'Get it on Google Play' : title} accessibilityHint={items[active]}
        onPress={() => { setPicked(true); onPress?.(items[active]) }}
        style={({ pressed }) => ({
          alignItems: 'center', justifyContent: 'center', borderRadius: radius, padding: 14,
          maxWidth: '100%', backgroundColor: pressed ? well : 'transparent',
        })}>
        {official && googlePlay ? (
          <Image accessible={false} source={googlePlay} defaultSource={googlePlay} resizeMode="contain"
            style={{ width: 56 * 478 / 142, height: 56 }} />
        ) : (
          <Text numberOfLines={2} style={{ color: ink, fontSize: 16, fontWeight: '600', textAlign: 'center' }}>
            {title}
          </Text>
        )}
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
        {picked && items.length > 0 && <View aria-hidden style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: accent }} />}
        <Text role="status" numberOfLines={2} style={{ color: muted, fontSize: 13, lineHeight: 18, textAlign: 'center', flexShrink: 1 }}>
          {picked && items.length ? title + ' · ' + items[active] : hint}
        </Text>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <GooglePlayButton {...theme} title="Google Play" items={["Phone","Tablet","TV"]} hint="Android devices" />
}

// For a Google Play listing, use the official badge for the target locale.
// Google Play and the Google Play logo are trademarks of Google LLC.
// https://partnermarketinghub.withgoogle.com/brands/google-play/google-play/lockups-icons-badges/#badges
// Provide an approved local image from the provider. See NOTICES.md.
// Catalog version: https://riffui.com/code/GooglePlayButton.tsx
const googlePlay: ImageProps["defaultSource"] = undefined
