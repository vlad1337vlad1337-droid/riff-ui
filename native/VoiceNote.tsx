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
// https://riffui.com/components/voice-note/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native'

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

export type VoiceNoteProps = Theme & {
  title?: string
  waveform?: readonly number[]
  playing: boolean
  elapsed: number
  duration: number
  speed: number
  onToggle: () => void
  onSeek: (seconds: number) => void
  onSpeedChange: (rate: number) => void
}

const levels = [
  .08,.23,.16,.53,.42,.71,.88,.59,.78,.42,.27,.12,.19,.32,.49,.35,.15,.28,.66,.9,.72,
  .54,.8,.99,.58,.67,.31,.16,.08,.2,.34,.18,.44,.67,.89,.73,.47,.51,.26,.44,.19,.23,.08,
]
const rates = [1, 1.5, 2, 0.75]
const clamp = (n: number, max: number) => Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0
const time = (n: number) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')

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

function Signal({ active, accent }: { active: boolean; accent: string }) {
  const reduced = useReducedMotion()
  const [phase] = React.useState(() => new Animated.Value(0))
  React.useEffect(() => {
    phase.setValue(0)
    if (!active || reduced) return
    const loop = Animated.loop(Animated.timing(phase, {
      toValue: 1, duration: 940, easing: Easing.linear, isInteraction: false,
      useNativeDriver: Platform.OS !== 'web',
    }))
    loop.start()
    return () => loop.stop()
  }, [active, reduced, phase])
  return (
    <View aria-hidden style={styles.signal}>
      {[8, 15, 21, 12, 6].map((height, i) => (
        <Animated.View key={height} style={[styles.signalBar, {
          height, backgroundColor: accent, transform: [{ scaleY: phase.interpolate({
            inputRange: [0, 0.25, 0.5, 0.75, 1],
            outputRange: i % 2 ? [1, 0.48, 1.2, 0.64, 1] : [1, 1.18, 0.48, 1.1, 1],
          }) }],
        }]} />
      ))}
    </View>
  )
}

// The host supplies audio and timing. A drag previews the position locally,
// then sends just one seek request when the pointer is released.
export function VoiceNote({
  title = 'Melody idea', waveform = levels, playing, elapsed, duration,
  speed, onToggle, onSeek, onSpeedChange, accent = '#ff5425', dark = false, radius = 14,
}: VoiceNoteProps) {
  const [scrub, setScrub] = React.useState<number | null>(null)
  const width = React.useRef(0)
  const total = Number.isFinite(duration) ? Math.max(0, duration) : 0
  const position = clamp(scrub ?? elapsed, total)
  const ratio = total ? position / total : 0
  const ink = dark ? '#fafafa' : '#171717'
  const muted = dark ? '#bcbcbc' : '#656565'
  const surface = dark ? '#202020' : '#fff'
  const signalColor = markColor(accent, dark)
  const sample = waveform.length ? waveform : levels
  const bars = React.useMemo(() => levels.map((_, i) => {
    const index = Math.round(i / (levels.length - 1) * (sample.length - 1))
    return Math.max(5, clamp(sample[index]!, 1) * 65)
  }), [sample])

  function positionAt(event: GestureResponderEvent) {
    return width.current > 0 ? total * clamp(event.nativeEvent.locationX / width.current, 1) : position
  }
  function step(delta: number) {
    if (total) onSeek(clamp(position + delta, total))
  }
  const keyboard = Platform.OS === 'web' ? {
    onKeyDown(event: { key: string; preventDefault(): void }) {
      const offsets: Record<string, number> = {
        ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -total, End: total,
      }
      const offset = offsets[event.key]
      if (typeof offset !== 'number') return
      event.preventDefault()
      step(offset)
    },
  } : {}

  return (
    <View style={[styles.card, {
      backgroundColor: surface, borderColor: dark ? '#393939' : '#e8e8e8', borderRadius: radius,
    }]}>
      <View style={styles.header}>
        <Signal active={playing} accent={signalColor} />
        <Text style={[styles.title, { color: ink }]} numberOfLines={1}>{title}</Text>
        <Pressable
          role="button"
          accessibilityLabel={speed + '× playback speed'}
          onPress={() => onSpeedChange(rates[(rates.indexOf(speed) + 1) % rates.length]!)}
          style={({ pressed }) => [styles.rateTarget, { opacity: pressed ? 0.7 : 1, outlineColor: ink }]}
        >
          <View style={[styles.rate, { backgroundColor: dark ? '#373737' : '#f1f1f2', borderRadius: radius }]}>
            <Text style={[styles.rateLabel, { color: ink }]}>{speed}×</Text>
          </View>
        </Pressable>
      </View>
      <View
        {...keyboard}
        accessible
        role="slider"
        accessibilityLabel="Playback position"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={position}
        aria-valuetext={time(position) + ' of ' + time(total)}
        aria-disabled={!total}
        tabIndex={total ? 0 : -1}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={event => step(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
        onLayout={event => { width.current = event.nativeEvent.layout.width }}
        onStartShouldSetResponder={() => total > 0}
        onResponderGrant={event => setScrub(positionAt(event))}
        onResponderMove={event => setScrub(positionAt(event))}
        onResponderTerminate={() => setScrub(null)}
        onResponderRelease={event => {
          onSeek(positionAt(event))
          setScrub(null)
        }}
        style={[styles.slider, { outlineColor: ink, borderRadius: radius },
          Platform.OS === 'web' && ({ touchAction: 'pan-y', cursor: 'ew-resize' } as object)]}
      >
        <View aria-hidden pointerEvents="none" style={styles.wave}>
          {bars.map((height, index) => (
            <View key={index} style={[styles.bar, {
              height,
              backgroundColor: (index + 0.5) / bars.length <= ratio ? signalColor : dark ? '#878789' : '#909095',
            }]} />
          ))}
          <View style={[styles.cursor, { left: `${ratio * 100}%`, backgroundColor: ink }]}>
            <View style={[styles.knob, { backgroundColor: ink }]} />
          </View>
        </View>
      </View>
      <View style={styles.controls}>
        <Text style={[styles.time, { color: ink }]}>{time(position)}</Text>
        <Pressable
          role="button"
          accessibilityLabel={playing ? 'Pause voice note' : 'Play voice note'}
          onPress={onToggle}
          style={({ pressed }) => [styles.play, {
            backgroundColor: ink, opacity: pressed ? 0.87 : 1, outlineColor: ink,
          }]}
        >
          {playing ? (
            <>
              <View style={[styles.pause, { backgroundColor: surface }]} />
              <View style={[styles.pause, { backgroundColor: surface }]} />
            </>
          ) : <View style={[styles.triangle, { borderLeftColor: surface }]} />}
        </Pressable>
        <Text style={[styles.time, { color: muted, textAlign: 'right' }]}>{time(total)}</Text>
      </View>
    </View>
  )
}

// Silent preview. Replace these controls with your own audio player.
export function Example(theme: Theme = {}) {
  const [playing, setPlaying] = React.useState(false)
  const [elapsed, seek] = React.useState(12)
  const [speed, setSpeed] = React.useState(1)
  const duration = 32
  React.useEffect(() => {
    if (!playing) return
    let previous = Date.now()
    const id = setInterval(() => {
      const now = Date.now()
      const delta = (now - previous) / 1000
      previous = now
      seek(t => Math.min(duration, t + delta * speed))
    }, 75)
    return () => clearInterval(id)
  }, [playing, speed])
  React.useEffect(() => { if (elapsed === duration) setPlaying(false) }, [elapsed])
  return (
    <VoiceNote
      {...theme}
      playing={playing}
      elapsed={elapsed}
      duration={duration}
      speed={speed}
      onSeek={seek}
      onSpeedChange={setSpeed}
      onToggle={() => {
        if (elapsed === duration) seek(0)
        setPlaying(!playing)
      }}
    />
  )
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, borderWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  signal: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  signalBar: { width: 3, borderRadius: 2 },
  title: { flex: 1, fontSize: 16, fontWeight: '600', letterSpacing: -0.5 },
  rateTarget: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  rate: { minWidth: 51, minHeight: 28, paddingHorizontal: 5, justifyContent: 'center', alignItems: 'center' },
  rateLabel: { fontWeight: '600', fontSize: 13, fontVariant: ['tabular-nums'] },
  slider: { height: 92, justifyContent: 'center', marginVertical: 9, cursor: 'pointer' },
  wave: { pointerEvents: 'none', height: 80, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bar: { width: '1.46%', borderRadius: 5 },
  cursor: { position: 'absolute', top: 0, bottom: 0, width: 2, borderRadius: 2, marginLeft: -1, alignItems: 'center' },
  knob: { width: 7, height: 7, borderRadius: 4, marginTop: -1 },
  controls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  time: { color: '#171717', fontSize: 13, fontVariant: ['tabular-nums'], fontWeight: '500', flex: 1 },
  play: { width: 48, height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  pause: { width: 5, height: 16, borderRadius: 1.5 },
  triangle: { borderWidth: 0, borderLeftWidth: 13, borderTopWidth: 8, borderBottomWidth: 8, borderColor: 'transparent', marginLeft: 3 },
})
