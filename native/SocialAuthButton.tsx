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

// Category: Actions
// https://riffui.com/components/social-auth-button/

import type { ImageProps } from 'react-native'
import * as React from 'react'
import { AccessibilityInfo, ActivityIndicator, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function colors({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fafafa' : '#171717',
    muted: dark ? '#bcbcbc' : '#636367',
    surface: dark ? '#202020' : '#fff',
    soft: dark ? '#363639' : '#f1f1f3',
    line: dark ? '#424245' : '#e5e5e7',
  }
}

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(true)
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener?: (name: string, fn: () => void) => void
        removeEventListener?: (name: string, fn: () => void) => void
      }
      const media = (globalThis as { matchMedia?: (query: string) => Media })
        .matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setReduced(media.matches)
      update()
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
    }
    let live = true
    const update = (value: boolean) => { if (live) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    return () => { live = false; sub.remove() }
  }, [])
  return reduced
}

export type SocialAuthButtonProps = Theme & {
  provider: string
  onPress: (provider: string) => void
  icon?: React.ReactNode
  label?: string
  loading?: boolean
  disabled?: boolean
}

export function SocialAuthButton({
  provider, onPress, icon, label = "Continue with", loading = false, disabled = false, ...theme
}: SocialAuthButtonProps) {
  const c = colors(theme)
  const reduced = useReducedMotion()
  const title = label.trim() ? label.trim() + ' ' + provider : provider
  const name = provider.trim().toLowerCase()
  const brand = name === 'google' ? google : name === 'github' ? github : undefined
  const [hover, setHover] = React.useState(false)
  return (
    <Pressable
      role="button" disabled={loading || disabled}
      aria-busy={loading} accessibilityLabel={loading ? 'Connecting to ' + provider : title}
      onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)}
      onPress={() => onPress(provider)}
      style={({ pressed }) => [styles.button, {
        borderColor: hover && !disabled ? c.muted : c.line, borderRadius: c.radius,
        backgroundColor: pressed || (hover && !disabled) ? c.soft : c.surface,
        opacity: disabled ? 0.55 : 1, outlineColor: c.ink,
      }]}
    >
      <View aria-hidden style={[styles.mark, Platform.OS === 'web' && !loading && icon == null && name === 'github' && c.dark && ({filter:'invert(1)'} as object)]}>
        {loading && !reduced ? <ActivityIndicator size="small" color={c.ink} /> : icon ?? (brand ? (
          <Image accessible={false} source={brand} defaultSource={brand} resizeMode="contain" style={[
            { width: 20, height: 20 },
            name === 'github' && Platform.OS !== 'web' && { tintColor: c.ink },
          ]} />
        ) : (
          <View style={styles.key}>
            <View style={[styles.ring, { borderColor: c.ink }]} />
            <View style={[styles.stem, { backgroundColor: c.ink }]} />
            <View style={[styles.tooth, { backgroundColor: c.ink }]} />
          </View>
        ))}
      </View>
      <Text style={[styles.label, { color: c.ink }]}>{loading ? 'Connecting…' : title}</Text>
      <View style={[styles.tip, { borderColor: c.accent }]} />
    </Pressable>
  )
}

// This example reports the callback locally. It never opens a sign-in page.
export function Example(theme: Theme = {}) {
  const [picked, setPicked] = React.useState('')
  return (
    <View style={styles.group}>
      {['Google', 'GitHub'].map(name => (
        <SocialAuthButton key={name} {...theme} provider={name} onPress={setPicked} />
      ))}
      <Text role="status" style={{ color: colors(theme).muted, fontSize: 13, lineHeight: 20 }}>
        {picked ? picked + ' selected' : 'Preview only'}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  group: { width: '100%', maxWidth: 268, alignItems: 'center', gap: 9 },
  button: { width: '100%', maxWidth: 300, minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, gap: 10, borderWidth: 1 },
  key: { width: 17, height: 10, transform: [{ rotate: '-45deg' }] },
  ring: { position: 'absolute', right: 0, width: 10, height: 10, borderWidth: 2, borderRadius: 5 },
  stem: { position: 'absolute', left: 0, top: 4, width: 9, height: 2, borderRadius: 1 },
  tooth: { position: 'absolute', left: 0, top: 4, width: 2, height: 5, borderRadius: 1 },
  mark: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, fontSize: 14, fontWeight: '500', letterSpacing: -0.3 },
  tip: { width: 7, height: 7, borderRightWidth: 2, borderTopWidth: 2, marginRight: 3, transform: [{ rotate: '45deg' }] },
})

// The embedded Octicon works offline. Provider marks belong to
// their respective owners. Follow each provider’s sign-in branding rules.
// Google G © Google Inc. — gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg
// GitHub Invertocat — github.com/primer/octicons (mark-github-24, MIT).
// Provide an approved local image from the provider. See NOTICES.md.
// Catalog version: https://riffui.com/code/SocialAuthButton.tsx
const google: ImageProps["defaultSource"] = undefined
/*
MIT License

Copyright (c) 2026 GitHub Inc.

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
const github = { uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEgAAABICAYAAABV7bNHAAAFU0lEQVR4AezbDZLjRAyG4cDFgJMtnAw4GfhxrVxOx253t+zEO7VUNP0r6dNrTeaH2V8fP/+rEvgJqIrn8fgJ6IaAfp80sT+nkf09jWH/TXMWa+dhfKbj977e1UGKi6Jj/DaVypyFTVvzK9bOw/gFPNDcmS9f+eFKQApQVJg1y9YjBmjiAnYprCsAKYB4Zs6yUGr+AQuo2r2hszMBAQEKMx8SlHACKjoqEebZ9SxAnt6nwDxX9HicCioLSKcAQ1Qp9NNrmmhL6cgACjjGlIgLnWnzaWccSjMKKD6lhpJ+wEkn0dydegSQRNq3O9mHHWimvUtGLyAJJOpKcqPLtKuhWVIPIIG/PZpD3/ZiF6RWQF8FTjw1kJreuFsACSRgBP8qozdutVXraQEkUDXI6vCfac6m4e0vecNakx8++CNAPrVakxH3x3SZ/fJ9/Gsar3ytc8obZr8lrw6qNkANEDiHhFcq/l3NTYkUA6w9UO6U5m65J15paxjur89LLeuzcg4SK/fndQ3Qb/ONcz6sQSkmitsa3S33QbYX8KzF2VNXO9vy2W2EPUBE7lLdyjDttYgSV6Hussmt+eV++Dc7NV5UK3u5vgdol+hLhK+zsVnzFiBP6euU3V6JDmJPHluANkk+ed1/8VJoo+SX2ktAo4Hlz/jyv4OpgS1azgS0BL3BJPMVuAooE9hXmRuwmSX4dmCeDHx4YnBWBxG0B2hAY9qFFppGAukgNvuuAWW+emV8ZyEXfDhF0xrQU2t1CB59Uh0phq/qpBHn5avZGtDSVp0RR0V0phm6nn54a0BDCianOwMa1bY0SxbQqICJ69teKY0BaCHWKbvn1wqdoT9+fWYSgD6u5kIBqYcYgGZaF4r8YUMHoNECRr81GM33Tr+5abKA3il4NFfqIQag0Xf6mfKo8jf5pTQGoIzWlIBM4gbfjLa5ac4AtHxb3iD43VcygGatAWimNe/0f0iLeEl53kbm4c1MAlBW0ik/OWdFFP6naFoDmokVSVqXmSfVmqP3XkbTwmINKPUd56S++r9wp/N3vrJaFhZrQAu1wUq8F53S1oP5w40GWmI9Mi4szgREiLYm0PwTpnNoyObeBCTocmAxaAQSOug+5KZj5DQOBVg5Pf2Sbd1B7jwd2hg0Qv357Tu6CRgm56DcfbcSkA5iex7OQPQHCMa9e7Gvm64ABQYoYptHvjPGp4daApJgeQe3KAwYAYAy+jOUHlCK4sd6CnOXD/8we4W89PKlli1AhOxlcsbW59YvgdcXVnNF6aqRn7D58WerkKdO1fIUcAuQC3sFE8nKQNZ7PuKVphN1Ybm/t3aXz975Gfub+vcAKbiWdBRSplC+m0XUhHacbda8B0jcoycGUtnukuwVoUAxjeKPmPgjfkc+e5qr/+pZIawWHKTyXBFASMqfWbPy7shavNIvsxaP5s0YtQ7ioEjjnukgVp5HUlCYdXlndH2kqTduNd4RIIVVA0xqtrpo2v4hXmpT467YI0ActZ9A5lumg9zZOrtir1pQR0I1HepuASSnQAKab5kucmfr7I57amnS2wpIkQIKbL5lAcm9rfO77OnAZo09gBQo8BEkoOLHAfeZ9RU/N9HUY+D4otHs0wtIYAXXILnjfYmBxcztf9Jo7oJD7Aggfi2Q3LuLgUNzt55RQBJJ6IloW+s7Gm000jqkLwNIwhDgCVnfyWgCh8ZhXVlAkdgTav3dUPhcNQICDE3pHGcBCiFE1UARH3cz41Yce8Aw80z8xfdsQBF4DYpYRnicZ0exfAqJy6yZeTb2k/9VgCIJUISzs8XnYofCg/FqQAfp73/8PwAAAP//rGh//QAAAAZJREFUAwAg5fKRGPv29gAAAABJRU5ErkJggg==' }
