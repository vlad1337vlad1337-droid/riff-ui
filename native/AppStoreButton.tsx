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
// https://riffui.com/components/app-store-button/

import type { ImageProps } from 'react-native'
import { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

export type AppStoreButtonProps = Theme & {
  title: string
  onPress?: () => void
  label: string
  hint: string
}

export function AppStoreButton({
  title, onPress, label, hint,
  dark = false, accent = '#ff5425', radius = 14,
}: AppStoreButtonProps) {
  const ink = dark ? '#fbfaf9' : '#18181d'
  const muted = dark ? '#c1c1c8' : '#54545f'
  const well = dark ? '#303037' : '#f2f2f5'
  const [picked, setPicked] = useState(false)
  const official = title === 'App Store' && label === 'Download on the'
  const action = [label, title].filter(Boolean).join(' ')

  return (
    <View style={{ width: '100%', maxWidth: 304, alignSelf: 'center', alignItems: 'center' }}>
      <Pressable role="button" accessibilityLabel={action}
        onPress={() => { setPicked(true); onPress?.() }}
        style={({ pressed }) => ({
          alignItems: 'center', justifyContent: 'center', borderRadius: radius, padding: 14,
          maxWidth: '100%', backgroundColor: pressed ? well : 'transparent',
        })}>
        {official && appStore ? (
          <Image accessible={false} source={appStore} defaultSource={appStore} resizeMode="contain"
            style={{ width: 56 * 425 / 142, height: 56 }} />
        ) : (
          <Text numberOfLines={2} style={{ color: ink, fontSize: 16, fontWeight: '600', textAlign: 'center' }}>
            {action}
          </Text>
        )}
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
        {picked && <View aria-hidden style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: accent }} />}
        <Text role="status" numberOfLines={2} style={{ color: muted, fontSize: 13, lineHeight: 18, textAlign: 'center', flexShrink: 1 }}>
          {picked ? title + ' selected' : hint}
        </Text>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <AppStoreButton {...theme} title="App Store" label="Download on the" hint="Requires iOS 17+" />
}

// Use for your own listed app under Apple's marketing agreement. Keep the
// complete badge intact. App Store is a service mark of Apple Inc.
// https://developer.apple.com/app-store/marketing/guidelines/
// Provide an approved local image from the provider. See NOTICES.md.
// Catalog version: https://riffui.com/code/AppStoreButton.tsx
const appStore: ImageProps["defaultSource"] = undefined
