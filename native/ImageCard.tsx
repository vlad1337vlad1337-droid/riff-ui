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
// https://riffui.com/components/image-card/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.192 : 0.294
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

export type ImageCardProps = Theme & {
  title: string
  location: string
  source?: ImageSourcePropType
  saved: boolean
  onSave: (saved: boolean) => void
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
      // Defer OS preference changes so a page with many mounted previews can update safely.
      let timer: ReturnType<typeof setTimeout> | undefined
      const changed = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = setTimeout(update, 0)
      }
      media.addEventListener?.('change', changed)
      return () => { if (timer !== undefined) clearTimeout(timer); media.removeEventListener?.('change', changed) }
    }
    let live = true
    const update = (value: boolean) => { if (live) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    return () => { live = false; sub.remove() }
  }, [])
  return reduced
}

// Anchor the scrim to the caption itself so wrapped text stays readable on pale photographs.
const gradient = 'linear-gradient(180deg, rgba(2,7,15,0) 0%, rgba(2,7,15,0.54) 25%, rgba(2,7,15,0.83) 100%)'
const scrim = Platform.OS === 'web' ? { backgroundImage: gradient } : { experimental_backgroundImage: gradient }
const frost = Platform.OS === 'web' ? { backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' } : {}

// Two clipped arcs keep the heart independent of platform fonts and icon packs.
function Heart({ saved, color }: { saved: boolean; color: string }) {
  const reduced = useReducedMotion()
  const previous = React.useRef(saved)
  const [phase] = React.useState(() => new Animated.Value(1))
  React.useEffect(() => {
    const changed = previous.current !== saved
    previous.current = saved
    if (reduced || !changed) {
      phase.setValue(1)
      return
    }
    phase.setValue(0)
    const animation = Animated.timing(phase, {
      toValue: 1, duration: saved ? 350 : 180, easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [saved, reduced, phase])

  const scale = phase.interpolate({
    inputRange: [0, 0.5, 0.78, 1],
    outputRange: saved ? [0.82, 1.21, 0.97, 1] : [0.87, 0.96, 0.99, 1],
  })
  return (
    <Animated.View aria-hidden style={[styles.heart, { transform: [{ scale }] }]}>
      {[1, -1].map(side => (
        <View key={side} style={[styles.half, { transform: [{ scaleX: side }] }]}>
          <View style={[styles.lobe, { borderColor: color, backgroundColor: saved ? color : 'transparent' }]} />
        </View>
      ))}
    </Animated.View>
  )
}

export function ImageCard({
  title, location, source, saved, onSave, accent = '#ff5425', dark = false, radius = 14,
}: ImageCardProps) {
  const ink = dark ? '#ffffff' : '#141419'
  const fill = dark ? 'rgba(20,20,25,0.86)' : 'rgba(255,255,255,0.90)'
  return (
    <View style={[styles.card, {
      borderRadius: radius, backgroundColor: dark ? '#203339' : '#406068',
    }]}>
      {source && (
        <Image
          source={source}
          defaultSource={Platform.OS === 'web' && !Array.isArray(source) ? source : undefined}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
        />
      )}
      <Pressable
        role="button"
        accessibilityLabel={saved ? 'Remove from saved' : 'Save ' + title}
        accessibilityState={{ selected: saved }}
        {...(Platform.OS === 'web' ? { 'aria-pressed': saved } : {})}
        onPress={() => onSave(!saved)}
        style={({ pressed }) => [styles.target, {
          opacity: pressed ? 0.88 : 1, outlineColor: '#fff', transform: [{ scale: 1 }],
        }]}
      >
        <View style={[styles.glass, {
          ...frost, backgroundColor: saved ? (dark ? '#141419' : '#fff') : fill,
          borderColor: dark ? 'rgba(255,255,255,0.33)' : 'rgba(20,20,25,0.13)',
        }]}>
          <Heart color={saved ? markColor(accent, dark) : ink} saved={saved} />
        </View>
      </Pressable>
      <View style={styles.caption}>
        <View pointerEvents="none" style={[styles.shade, scrim]} />
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        <View style={styles.place}>
          <View aria-hidden style={styles.pin}>
            <View style={styles.dot} />
          </View>
          <Text style={styles.location} numberOfLines={2}>{location}</Text>
        </View>
      </View>
    </View>
  )
}

// Pass a bundled image (require) or a remote URL to the source prop.
export function Example({ source = previewPhotos[0] ? {uri:previewPhotos[0]} : undefined, ...theme }: Theme & { source?: ImageSourcePropType } = {}) {
  const [saved, setSaved] = React.useState(false)
  return (
    <ImageCard {...theme} source={source} title="Dolomites" location="South Tyrol, Italy"
      saved={saved} onSave={setSaved} />
  )
}

const styles = StyleSheet.create({
  card: {
    width: '100%', maxWidth: 312, aspectRatio: 0.96, alignSelf: 'center',
    justifyContent: 'flex-end', overflow: 'hidden',
  },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, top: -60 },
  target: {
    position: 'absolute', top: 12, right: 12, width: 46, height: 46, borderRadius: 23,
    alignItems: 'center', justifyContent: 'center',
  },
  glass: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, overflow: 'hidden',
  },
  heart: { flexDirection: 'row', width: 20, height: 20 },
  half: { width: 10, height: 20, overflow: 'hidden' },
  lobe: {
    position: 'absolute', left: 3.3, top: 0.25, width: 11, height: 19,
    borderWidth: 2, borderTopLeftRadius: 5.5, borderTopRightRadius: 5.5,
    borderBottomWidth: 0, transform: [{ rotate: '-45deg' }],
  },
  caption: { paddingLeft: 19, paddingRight: 49, paddingBottom: 20, gap: 3 },
  title: { fontWeight: '600', fontSize: 24, lineHeight: 30, color: '#fff', letterSpacing: -0.85 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 1 },
  pin: {
    width: 11, height: 11, marginTop: -2, borderRadius: 6, borderBottomLeftRadius: 1,
    transform: [{ rotate: '-45deg' }], alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: '#fff',
  },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#fff' },
  location: { color: '#fff', fontSize: 13, lineHeight: 18, letterSpacing: -0.2, flexShrink: 1 },
})

// Optional image URIs in demo order. Empty by default for a portable example.
const previewPhotos: string[] = []
