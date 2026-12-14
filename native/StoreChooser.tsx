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
// https://riffui.com/components/store-chooser/

import type { ImageProps } from 'react-native'
import { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

export type StoreChooserProps = Theme & {
  title: string
  items: readonly string[]
  onPress?: (platform: string) => void
  hint: string
}

export function StoreChooser({
  title, items, onPress, hint,
  dark = false, accent = '#ff5425', radius = 14,
}: StoreChooserProps) {
  const ink = dark ? '#fbfaf9' : '#18181d'
  const muted = dark ? '#c1c1c8' : '#54545f'
  const well = dark ? '#303037' : '#f2f2f5'
  const [picked, setPicked] = useState<string>()
  const selection = picked && items.includes(picked) ? picked : undefined

  return (
    <View style={{ width: '100%', maxWidth: 304, alignSelf: 'center', alignItems: 'center' }}>
      <Text numberOfLines={2} style={{ color: ink, fontSize: 16, fontWeight: '600', textAlign: 'center', letterSpacing: -.3 }}>
        {title}
      </Text>
      {items.map((item, index) => {
        const name = item.toLowerCase().replace(/\s+/g, '')
        const badge = name === 'appstore' ? appStore : name === 'googleplay' ? googlePlay : undefined
        return (
          <Pressable key={index} role="button" accessibilityLabel={item}
            onPress={() => { setPicked(item); onPress?.(item) }}
            style={({ pressed }) => ({
              minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius, maxWidth: '100%',
              paddingHorizontal: 12, paddingVertical: badge ? 12 : 8, backgroundColor: pressed ? well : 'transparent',
            })}>
            {badge ? (
              <Image accessible={false} source={badge} defaultSource={badge} resizeMode="contain"
                style={{ width: 48 * (badge === appStore ? 425 : 478) / 142, height: 48 }} />
            ) : (
              <Text numberOfLines={2} style={{ color: ink, fontSize: 15, fontWeight: '600', textAlign: 'center' }}>
                {item}
              </Text>
            )}
          </Pressable>
        )
      })}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
        {selection !== undefined && <View aria-hidden style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: accent }} />}
        <Text role="status" numberOfLines={2} style={{ color: muted, fontSize: 13, lineHeight: 18, textAlign: 'center', flexShrink: 1 }}>
          {selection ? selection + ' selected' : hint}
        </Text>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <StoreChooser {...theme} title="Get the mobile app" items={["App Store","Google Play"]} hint="Preview only" />
}

// Use for your own listed app under Apple's marketing agreement. Keep the
// complete badge intact. App Store is a service mark of Apple Inc.
// https://developer.apple.com/app-store/marketing/guidelines/
// Provide an approved local image from the provider. See NOTICES.md.
// Catalog version: https://riffui.com/code/StoreChooser.tsx
const appStore: ImageProps["defaultSource"] = undefined

// For a Google Play listing, use the official badge for the target locale.
// Google Play and the Google Play logo are trademarks of Google LLC.
// https://partnermarketinghub.withgoogle.com/brands/google-play/google-play/lockups-icons-badges/#badges
// Provide an approved local image from the provider. See NOTICES.md.
// Catalog version: https://riffui.com/code/StoreChooser.tsx
const googlePlay: ImageProps["defaultSource"] = undefined
