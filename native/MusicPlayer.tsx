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
// https://riffui.com/components/music-player/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Image, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.27 : 0.23
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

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

function useReveal(key: string | number | boolean, allowed: boolean) {
  const [progress] = React.useState(() => new Animated.Value(1))
  const previous = React.useRef(key)
  React.useEffect(() => {
    const changed = previous.current !== key
    previous.current = key
    if (!allowed || !changed) {
      progress.setValue(1)
      return
    }
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 230, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [key, allowed, progress])
  return progress
}

export type MusicPlayerProps = Theme & {
  title: string
  artist: string
  artworkUri?: string
  playing: boolean
  elapsed: number
  duration: number
  onToggle: () => void
  onPrevious: () => void
  onNext: () => void
  liked?: boolean
  shuffle?: boolean
  repeat?: boolean
  onLikeChange?: (liked: boolean) => void
  onShuffleChange?: (shuffle: boolean) => void
  onRepeatChange?: (repeat: boolean) => void
  onSeek?: (seconds: number) => void
}

function formatTime(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
}

function RecordCover({ accent }: { accent: string }) {
  return (
    <View accessible={false} style={[StyleSheet.absoluteFill, { backgroundColor: accent }]}>
      <View style={styles.disc}>
        {Array.from({ length: 14 }, (_, index) => (
          <View key={index} style={[styles.groove, {
            width: 184 - index * 8, height: 184 - index * 8,
          }]} />
        ))}
        <View style={[styles.label, { backgroundColor: accent }]}>
          <View style={styles.hole} />
        </View>
      </View>
      <View style={styles.stripes}>
        {[0, 1, 2, 3].map(i => <View key={i} style={styles.stripe} />)}
      </View>
    </View>
  )
}

function Equalizer({ color, motion }: { color: string; motion: boolean }) {
  const [beat] = React.useState(() => new Animated.Value(0))
  React.useEffect(() => {
    if (!motion) {
      beat.setValue(0)
      return
    }
    const loop = Animated.loop(Animated.timing(beat, {
      toValue: 1, duration: 940, easing: Easing.linear, isInteraction: false,
      useNativeDriver: Platform.OS !== 'web',
    }))
    loop.start()
    return () => loop.stop()
  }, [motion, beat])
  return (
    <View aria-hidden style={styles.equalizer}>
      {[[0.45, 1, 0.32, 0.84, 0.45], [1, 0.5, 0.86, 0.4, 1], [0.65, 0.32, 1, 0.5, 0.65]].map((levels, i) => (
        <Animated.View key={i} style={[styles.bar, {
          backgroundColor: color,
          transform: [{ scaleY: beat.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: levels }) }],
        }]} />
      ))}
    </View>
  )
}

// All icons are drawn with native views, including the two mirrored halves of the heart.
function Heart({ color, liked }: { color: string; liked: boolean }) {
  return (
    <View aria-hidden style={{ flexDirection: 'row' }}>
      {[1, -1].map(side => (
        <View key={side} style={{ width: 10, height: 20, overflow: 'hidden', transform: [{ scaleX: side }] }}>
          <View style={[styles.half, { borderColor: color, backgroundColor: liked ? color : 'transparent' }]} />
        </View>
      ))}
    </View>
  )
}

function ModeIcon({ color, repeat }: { color: string; repeat: boolean }) {
  return (
    <View aria-hidden style={styles.mode}>
      {[1, -1].map(side => (
        <View key={side} style={[StyleSheet.absoluteFill, {
          transform: [{ scaleY: side }, { scaleX: repeat ? side : 1 }],
        }]}>
          {repeat ? (
            <View style={[styles.loop, { borderColor: color }]} />
          ) : (
            <>
              <View style={[styles.segment, { backgroundColor: color, bottom: 3, left: 0 }]} />
              <View style={[styles.cross, { backgroundColor: color }]} />
              <View style={[styles.segment, { backgroundColor: color, top: 3, right: 0 }]} />
            </>
          )}
          <View style={[styles.arrow, { borderColor: color }]} />
        </View>
      ))}
    </View>
  )
}

type TimelineProps = {
  total: number
  position: number
  accent: string
  muted: string
  background: string
  onSeek?: (seconds: number) => void
}

function Timeline({ total, position, accent, muted, background, onSeek }: TimelineProps) {
  const [focused, setFocused] = React.useState(false)
  const width = React.useRef(0)
  const percent = total ? (position / total) * 100 : 0
  const label = formatTime(position) + ' of ' + formatTime(total)
  const seekable = Boolean(onSeek && total > 0)
  function seek(x: number) {
    if (width.current > 0) onSeek?.(Math.max(0, Math.min(1, x / width.current)) * total)
  }
  return (
    <View
      style={styles.timeline}
      onLayout={event => { width.current = event.nativeEvent.layout.width }}
    >
      <View
        pointerEvents="none"
        accessible={!seekable}
        role={seekable ? undefined : 'progressbar'}
        accessibilityLabel={seekable ? undefined : 'Track progress'}
        accessibilityValue={seekable ? undefined : { min: 0, max: 100, now: Math.round(percent), text: label }}
        style={[styles.rail, { backgroundColor: background }]}
      >
        <View style={[styles.fill, { backgroundColor: accent, width: `${percent}%` }]} />
        {seekable && <View style={[styles.thumb, { left: `${percent}%`, backgroundColor: accent }]} />}
      </View>
      <View pointerEvents="none" style={styles.timeRow}>
        <Text style={[styles.time, { color: muted }]}>{formatTime(position)}</Text>
        <Text style={[styles.time, { color: muted }]}>{formatTime(total)}</Text>
      </View>
      {focused && <View pointerEvents="none" style={[styles.focus, { borderColor: muted }]} />}
      {onSeek && total > 0 && (Platform.OS === 'web' ?
        // The browser range supports mouse, touch, arrow keys, Home and End.
        React.createElement('input', {
          type: 'range', 'aria-label': 'Track position', 'aria-valuetext': label,
          min: 0, max: total, step: 0.05, value: position,
          onChange: (event: { currentTarget: { value: string } }) => onSeek(Number(event.currentTarget.value)),
          onKeyDown: (event: { key: string; preventDefault(): void }) => {
            const step = event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -5 :
              event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 5 : 0
            if (!step) return
            event.preventDefault()
            onSeek(Math.max(0, Math.min(total, position + step)))
          },
          onFocus: () => setFocused(true), onBlur: () => setFocused(false),
          style: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, margin: 0, cursor: 'pointer' },
        }) : (
          <View
            style={StyleSheet.absoluteFill} accessible accessibilityRole="adjustable"
            accessibilityLabel="Track position"
            accessibilityValue={{ min: 0, max: Math.ceil(total), now: Math.floor(position), text: label }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={event => {
              const delta = event.nativeEvent.actionName === 'increment' ? 5 : -5
              onSeek(Math.max(0, Math.min(total, position + delta)))
            }}
            onStartShouldSetResponder={() => true}
            onResponderGrant={event => seek(event.nativeEvent.locationX)}
            onResponderMove={event => seek(event.nativeEvent.locationX)}
          />
        )
      )}
    </View>
  )
}

// The host app supplies the audio engine and playback state.
export function MusicPlayer({
  title, artist, artworkUri, elapsed, duration, playing, onToggle, onNext, onPrevious, onSeek,
  liked = false, shuffle = false, repeat = false, onLikeChange, onShuffleChange, onRepeatChange,
  accent = '#ff5425', dark = false, radius = 14,
}: MusicPlayerProps) {
  const allowed = useMotionAllowed()
  const playback = useReveal(playing, allowed)
  const like = useReveal(liked, allowed)
  const song = useReveal(title + artist, allowed)
  const ink = dark ? '#fafafa' : '#141414'
  const muted = dark ? '#bcbcbc' : '#636365'
  const surface = dark ? '#1e1e21' : '#fff'
  const controlColor = markColor(accent, dark)
  const line = dark ? '#404044' : '#e9e9eb'
  const total = Number.isFinite(duration) ? Math.max(0, duration) : 0
  const position = Number.isFinite(elapsed) ? Math.max(0, Math.min(elapsed, total)) : 0

  function modeButton(isRepeat: boolean, enabled: boolean, change?: (value: boolean) => void) {
    if (!change) return null
    return (
      <Pressable
        role="button" accessibilityLabel={isRepeat ? 'Repeat track' : 'Shuffle'}
        aria-pressed={enabled} accessibilityState={Platform.OS === 'web' ? undefined : { selected: enabled }}
        onPress={() => change(!enabled)} style={control}
      >
        <ModeIcon color={enabled ? controlColor : muted} repeat={isRepeat} />
        {enabled && <View style={[styles.dot, { backgroundColor: controlColor }]} />}
      </Pressable>
    )
  }
  function skipButton(next: boolean) {
    return (
      <Pressable role="button" accessibilityLabel={next ? 'Next track' : 'Previous track'}
        onPress={next ? onNext : onPrevious} style={control}>
        <View aria-hidden style={{ flexDirection: 'row', transform: [{ scaleX: next ? 1 : -1 }] }}>
          <View style={[styles.triangle, { borderLeftColor: ink }]} />
          <View style={[styles.stop, { backgroundColor: ink }]} />
        </View>
      </Pressable>
    )
  }
  return (
    <View testID="riff-player" style={[styles.card, {
      backgroundColor: surface, borderColor: line, borderRadius: radius,
    }]}>
      <View style={[styles.artwork, { borderRadius: Math.max(0, radius * 0.65) }]}>
        <RecordCover accent={accent} />
        {artworkUri ? <Image defaultSource={Platform.OS==='web'?{uri:artworkUri}:undefined} source={{ uri: artworkUri }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
      </View>
      <View style={styles.body}>
        <View style={styles.meta}>
          <Animated.View style={{
            flex: 1, opacity: song.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
            transform: [{ translateX: song.interpolate({ inputRange: [0, 1], outputRange: [9, 0] }) }],
          }}>
            <View style={styles.track}>
              <Text style={[styles.title, { color: ink }]} numberOfLines={1}>{title}</Text>
              {playing && <Equalizer color={controlColor} motion={allowed} />}
            </View>
            <Text style={[styles.artist, { color: muted }]} numberOfLines={1}>{artist}</Text>
          </Animated.View>
          {onLikeChange && (
            <Pressable
              role="button" accessibilityLabel="Like track"
              aria-pressed={liked} accessibilityState={Platform.OS === 'web' ? undefined : { selected: liked }}
              onPress={() => onLikeChange(!liked)}
              style={({ pressed }) => [styles.heart, { opacity: pressed ? 0.65 : 1 }]}
            >
              <Animated.View style={{ transform: [{ scale: like.interpolate({
                inputRange: [0, 0.55, 1], outputRange: [0.76, 1.14, 1],
              }) }] }}>
                <Heart liked={liked} color={liked ? controlColor : ink} />
              </Animated.View>
            </Pressable>
          )}
        </View>
        <Timeline {...{ total, position, accent: controlColor, muted, background: line, onSeek }} />
        <View style={[styles.controls, !onShuffleChange && !onRepeatChange && styles.compact]}>
          {modeButton(false, shuffle, onShuffleChange)}
          {skipButton(false)}
          <Pressable
            role="button" accessibilityLabel={playing ? 'Pause' : 'Play'} onPress={onToggle}
            style={({ pressed }) => [styles.play, { backgroundColor: ink, opacity: pressed ? 0.74 : 1 }]}
          >
            <Animated.View aria-hidden style={{
              flexDirection: 'row',
              transform: [{ scale: playback.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.65, 1.06, 1] }) }],
            }}>
              {playing ? (
                <>
                  <View style={[styles.pause, { backgroundColor: surface }]} />
                  <View style={[styles.pause, { backgroundColor: surface }]} />
                </>
              ) : <View style={[styles.triangle, { borderLeftColor: surface, marginLeft: 3 }]} />}
            </Animated.View>
          </Pressable>
          {skipButton(true)}
          {modeButton(true, repeat, onRepeatChange)}
        </View>
      </View>
    </View>
  )
}

function control({ pressed }: { pressed: boolean }) {
  return [styles.control, { opacity: pressed ? 0.55 : 1 }]
}

const tracks = [
  { title: 'Drift', artist: 'Echo Theory', duration: 34.286 },
  { title: 'Alpine', artist: 'Sol & Sky', duration: 32.727 },
  { title: 'Bloom', artist: 'Mira Lane', duration: 32 },
]

// This demo advances a clock without playing sound.
export function Example(theme: Theme = {}) {
  const [index, setIndex] = React.useState(0)
  const [playing, setPlaying] = React.useState(false)
  const [elapsed, setElapsed] = React.useState(10)
  const [liked, setLiked] = React.useState<number[]>([])
  const [shuffle, setShuffle] = React.useState(false)
  const [repeat, setRepeat] = React.useState(false)
  const track = tracks[index]!

  function skip(delta: number) {
    const offset = delta > 0 && shuffle && Math.random() < 0.5 ? 2 : delta
    setIndex(i => (i + offset + tracks.length) % tracks.length)
    setElapsed(0)
  }

  React.useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setElapsed(t => t + 1), 1000)
    return () => clearInterval(id)
  }, [playing])

  React.useEffect(() => {
    if (!playing || elapsed < track.duration) return
    if (repeat) setElapsed(0)
    else skip(1)
  }, [elapsed, track.duration, repeat, playing, shuffle])

  return (
    <MusicPlayer
      {...theme} {...track} artworkUri={previewPhotos[index]} playing={playing} elapsed={elapsed}
      onToggle={() => setPlaying(p => !p)}
      onPrevious={() => skip(-1)} onNext={() => skip(1)}
      onSeek={setElapsed} shuffle={shuffle} onShuffleChange={setShuffle}
      repeat={repeat} onRepeatChange={setRepeat} liked={liked.includes(index)}
      onLikeChange={like => setLiked(ids => like ? [...ids, index] : ids.filter(id => id !== index))}
    />
  )
}

const styles = StyleSheet.create({
  card: { alignSelf: 'center', width: '100%', maxWidth: 420, borderWidth: 1, padding: 12 },
  artwork: { width: '100%', aspectRatio: 1.28, overflow: 'hidden' },
  disc: {
    position: 'absolute', right: -14, top: '50%', marginTop: -97, width: 194, height: 194,
    borderRadius: 97, backgroundColor: '#171717', alignItems: 'center', justifyContent: 'center',
  },
  groove: { position: 'absolute', borderRadius: 100, borderWidth: 1, borderColor: '#393838' },
  label: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  hole: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#151515' },
  stripes: { position: 'absolute', top: 14, left: 16, flexDirection: 'row', transform: [{ skewX: '-18deg' }] },
  stripe: { width: 4, height: 18, marginRight: 2, backgroundColor: '#fff' },
  body: { paddingHorizontal: 9, paddingTop: 14, paddingBottom: 5 },
  meta: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  track: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 19, lineHeight: 25, fontWeight: '600', letterSpacing: -0.5, flexShrink: 1 },
  artist: { marginTop: 1, fontSize: 13, lineHeight: 19 },
  equalizer: { flexDirection: 'row', gap: 2, alignItems: 'center' },
  bar: { width: 3, height: 14, borderRadius: 2 },
  heart: { width: 44, height: 44, marginRight: -4, alignItems: 'center', justifyContent: 'center' },
  half: {
    position: 'absolute', width: 12, height: 18, top: 0, left: 2, borderWidth: 2,
    borderRadius: 6, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, transform: [{ rotate: '-45deg' }],
  },
  timeline: { marginTop: 4, minHeight: 44, paddingTop: 14 },
  rail: { height: 4, borderRadius: 2 },
  fill: { height: 4, borderRadius: 2 },
  thumb: { height: 10, width: 10, borderRadius: 5, marginLeft: -5, top: -3, position: 'absolute' },
  focus: { position: 'absolute', left: -6, right: -6, top: 4, bottom: 0, borderRadius: 6, borderWidth: 2 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 7 },
  time: { fontSize: 11, lineHeight: 16, fontVariant: ['tabular-nums'] },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: -3 },
  compact: { justifyContent: 'center', gap: 8 },
  control: { flex: 1, maxWidth: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  play: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 23 },
  triangle: { borderWidth: 0, borderLeftWidth: 13, borderTopWidth: 8, borderBottomWidth: 8, borderColor: 'transparent' },
  stop: { width: 2.5, height: 16, borderRadius: 1 },
  pause: { width: 4, height: 16, marginHorizontal: 2, borderRadius: 1 },
  mode: { width: 16, height: 16 },
  dot: { position: 'absolute', bottom: 5, width: 4, height: 4, borderRadius: 2 },
  loop: { position: 'absolute', top: 3, left: 0, width: 15, height: 6, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 3 },
  segment: { position: 'absolute', width: 4, height: 1.5, borderRadius: 1 },
  cross: { position: 'absolute', top: 7.25, left: 1, height: 1.5, width: 14, borderRadius: 1, transform: [{ rotate: '-43deg' }] },
  arrow: { position: 'absolute', top: 1, right: 0, width: 6, height: 6, borderRightWidth: 2, borderTopWidth: 2, transform: [{ rotate: '45deg' }] },
})

// Optional image URIs in demo order. Empty by default for a portable example.
const previewPhotos: string[] = []
