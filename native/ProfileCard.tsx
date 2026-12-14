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
// https://riffui.com/components/profile-card/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Image, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Opt in only after checking the platform preference. Safe for server rendering.
function useMotionAllowed() {
  const [allowed, setAllowed] = React.useState(false)
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener(event: 'change', handler: () => void): void
        removeEventListener(event: 'change', handler: () => void): void
      }
      const browser = globalThis as { matchMedia?: (query: string) => Media }
      const media = browser.matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setAllowed(!media.matches)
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
    const update = (reduced: boolean) => { if (live) setAllowed(!reduced) }
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    return () => { live = false; sub.remove() }
  }, [])
  return allowed
}

// The two clipped circles meet at a common tangent on the centerline.
const Waves = React.memo(function Waves() {
  return (
    <View accessible={false} style={styles.waves}>
      {[-1, 1].map(side => (
        <View key={side} style={styles.half}>
          {Array.from({ length: 19 }, (_, i) => {
            const t = i / 18
            const angle = 0.21 + t * 0.63
            const y = 18 + t * 56
            const r = 129.5 // Center of the one-pixel stroke.
            return (
              <View key={i} style={[styles.arc, {
                left: side < 0 ? 20 : -130, top: -130,
                transform: [
                  { translateX: side * r * Math.sin(angle) },
                  { translateY: y - side * r * Math.cos(angle) },
                ],
                opacity: 0.36 + t * 0.38,
              }]} />
            )
          })}
        </View>
      ))}
    </View>
  )
})

function useFollowTransition(following: boolean) {
  const allowed = useMotionAllowed()
  const [mix] = React.useState(() => new Animated.Value(following ? 1 : 0))
  React.useEffect(() => {
    const toValue = following ? 1 : 0
    if (!allowed) {
      mix.setValue(toValue)
      return
    }
    const animation = Animated.timing(mix, {
      toValue, duration: 155, easing: Easing.inOut(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [following, allowed, mix])
  return mix
}

export type ProfileCardProps = Theme & {
  name: string
  subtitle: string
  avatarUri?: string
  compact?: boolean
  following: boolean
  onFollowChange: (following: boolean) => void
}

export function ProfileCard({
  name, subtitle, avatarUri, following, onFollowChange, compact = false,
  accent = '#ff5425', dark = false, radius = 14,
}: ProfileCardProps) {
  const mix = useFollowTransition(following)
  const surface = dark ? '#202020' : '#fff'
  const ink = dark ? '#fafafa' : '#171717'
  const muted = dark ? '#bcbcbc' : '#696969'
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('')

  return (
    <View style={[styles.card, {
      backgroundColor: surface, borderColor: dark ? '#393939' : '#e8e8e8', borderRadius: radius,
    }]}>
      {!compact && <View style={[styles.cover, { backgroundColor: accent, borderRadius: Math.max(0, radius - 5) }]}>
        <Waves />
      </View>}
      <View style={compact?styles.compact:styles.body}>
        <View style={[styles.row,compact&&{alignItems:'center',gap:7}]}>
          <View style={[styles.avatar, compact&&styles.smallAvatar, { borderColor: surface, backgroundColor: ink }]}>
            <Text style={[styles.initials, compact&&{fontSize:14}, { color: surface }]}>{initials.toUpperCase()}</Text>
            {avatarUri ? <Image defaultSource={Platform.OS==='web'?{uri:avatarUri}:undefined} source={{ uri: avatarUri }} style={styles.photo} resizeMode="cover" /> : null}
          </View>
          {compact && <View style={{flex:1}}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{color:ink,fontWeight:'600',fontSize:14,letterSpacing:-0.45}}>{name}</Text>
            <Text numberOfLines={1} style={{color:muted,fontSize:12,marginTop:2}}>{subtitle}</Text>
          </View>}
          <Pressable
            role="button"
            accessibilityLabel={(following ? 'Following ' : 'Follow ') + name}
            aria-pressed={following}
            accessibilityState={{ selected: following }}
            onPress={() => onFollowChange(!following)}
            style={({ pressed }) => [styles.button, compact&&styles.smallButton, {
              borderRadius: Math.min(radius * 1.6, 24), outlineColor: ink,
              backgroundColor: ink, opacity: pressed ? 0.91 : 1,
            }]}
          >
            <Animated.View aria-hidden style={[styles.action, StyleSheet.absoluteFill, {
              opacity: mix.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
            }]}>
              {!compact&&<View style={styles.plus}>
                <View style={[styles.stroke, { backgroundColor: surface }]} />
                <View style={[styles.stroke, { backgroundColor: surface, transform: [{ rotate: '90deg' }] }]} />
              </View>}
              <Text style={[styles.label, compact&&{fontSize:12}, { color: surface }]}>Follow</Text>
            </Animated.View>
            <Animated.View aria-hidden style={[styles.action, { opacity: mix }]}>
              {!compact&&<View style={[styles.check, { borderColor: surface }]} />}
              <Text style={[styles.label, compact&&{fontSize:12}, { color: surface }]}>Following</Text>
            </Animated.View>
          </Pressable>
        </View>
        {!compact&&<><Text style={[styles.name, { color: ink }]}>{name}</Text>
        <Text style={[styles.subtitle, { color: muted }]}>{subtitle}</Text></>}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [following, setFollowing] = React.useState(false)
  return (
    <ProfileCard
      {...theme}
      avatarUri={previewPhotos[0]}
      name="Anna Cole"
      subtitle="Product designer in Toronto"
      following={following}
      onFollowChange={setFollowing}
    />
  )
}

const styles = StyleSheet.create({
  card: { alignSelf: 'center', width: '100%', maxWidth: 312, padding: 8, borderWidth: 1 },
  cover: { height: 90, overflow: 'hidden' },
  waves: { width: 300, height: 90, alignSelf: 'center', flexDirection: 'row' },
  half: { width: 150, height: 90, overflow: 'hidden' },
  arc: { position: 'absolute', width: 260, height: 260, borderWidth: 1, borderRadius: 130, borderColor: '#fff' },
  compact:{padding:6},
  smallAvatar:{width:38,height:38,borderRadius:19,borderWidth:0,marginLeft:0,marginTop:0},
  smallButton:{marginTop:0,width:76,minHeight:38},
  body: { paddingHorizontal: 10, paddingBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  avatar: {
    width: 72, height: 72, marginTop: -32, marginLeft: -4, borderRadius: 38,
    justifyContent: 'center', alignItems: 'center', borderWidth: 4, overflow: 'hidden',
  },
  initials: { fontSize: 24, fontWeight: '700', letterSpacing: -0.8 },
  photo: { ...StyleSheet.absoluteFillObject, borderRadius: 34 },
  button: { minHeight: 44, width: 108, flexShrink: 1, marginTop: 8, justifyContent: 'center', overflow: 'hidden' },
  action: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  label: { fontWeight: '600', fontSize: 14, letterSpacing: -0.3, flexShrink: 1 },
  plus: { width: 13, height: 13, justifyContent: 'center', alignItems: 'center' },
  stroke: { position: 'absolute', width: 12, height: 2, borderRadius: 1 },
  check: { width: 12, height: 7, marginTop: -3, borderBottomWidth: 2, borderLeftWidth: 2, transform: [{ rotate: '-45deg' }] },
  name: { fontSize: 20, fontWeight: '700', letterSpacing: -0.6, marginTop: 8 },
  subtitle: { fontSize: 14, lineHeight: 20, marginTop: 4 },
})

// Optional image URIs in demo order. Empty by default for a portable example.
const previewPhotos: string[] = []
