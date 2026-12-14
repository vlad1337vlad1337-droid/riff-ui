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

// Category: Voice
// https://riffui.com/components/audio-player/

import * as React from 'react'
import { type DimensionValue, AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.24 : 0.255
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  const ink = dark ? '#fafafa' : '#171717'
  const muted = dark ? '#bcbcc2' : '#62626a'
  const soft = dark ? '#343437' : '#f3f3f5'
  const surface = dark ? '#202023' : '#ffffff'
  const card = {
    backgroundColor: surface, borderColor: dark ? '#39393e' : '#e5e5ea', borderWidth: 1,
    alignSelf: 'center', width: '100%', maxWidth: 308, padding: 16, gap: 12, borderRadius: radius,
  } as const
  return { ink, muted, soft, surface, accent: markColor(accent, dark), card, radius }
}
const row = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const
const center = { alignItems: 'center', justifyContent: 'center' } as const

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

function useSignal(on: boolean) {
  const reduced = useReducedMotion()
  const [phase] = React.useState(() => new Animated.Value(0))
  React.useEffect(() => {
    phase.stopAnimation()
    if (!on || reduced) { phase.setValue(0); return }
    const effect = Animated.loop(Animated.timing(phase, {
      toValue: 1, duration: 1400, easing: Easing.linear, isInteraction: false, useNativeDriver: Platform.OS !== 'web',
    }))
    effect.start()
    return () => effect.stop()
  }, [phase, on, reduced])
  return phase
}

function Line({ active, accent }: { active: boolean; accent: string }) {
  const phase = useSignal(active)
  return <View aria-hidden style={{ ...row, gap: 3, height: 24 }}>
    {[8, 15, 21, 12, 7].map((height, i) => <Animated.View key={height} style={{
      width: 3, borderRadius: 2, height, backgroundColor: accent, transform: [{scaleY: phase.interpolate({
        inputRange: [0, .25, .5, .75, 1], outputRange: i % 2 ? [1,.5,1.1,.7,1] : [1,1.1,.6,1.1,1],
      })}],
    }}/>)}
  </View>
}
export type AudioPlayerProps = Theme & {
  title: string
  playing: boolean
  elapsed: number
  duration: number
  onSeek: (seconds: number) => void
  onToggle: () => void
}

const stamp = (n: number) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')

export function AudioPlayer({ title, elapsed, duration, playing, onSeek, onToggle, ...theme }: AudioPlayerProps) {
  const c = palette(theme)
  const total = Number.isFinite(duration) ? Math.max(0, duration) : 0
  const clamp = (n: number) => Math.max(0, Math.min(total, n || 0))
  const time = clamp(elapsed)
  const width = React.useRef(0)
  const [preview, scrub] = React.useState<number | null>(null)
  const current = preview ?? time
  const percent = total ? Math.round(current / total * 10000) / 100 : 0
  function at(x: number) {
    return width.current ? clamp(x / width.current * total) : current
  }
  const keys = Platform.OS === 'web' ? {
    onKeyDown(event: { key: string; preventDefault(): void }) {
      const shifts: Record<string, number> = {
        Home: -total, End: total, ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1,
      }
      const delta = shifts[event.key]
      if (typeof delta !== 'number') return
      event.preventDefault()
      onSeek(clamp(current + delta))
    },
  } : {}
  const skip = (step: number) => <Pressable role="button" onPress={() => onSeek(clamp(time + step))}
    accessibilityLabel={(step < 0 ? '−10 back' : '+10 forward') + ' seconds'}
    style={({ pressed }) => [center, { width: 48, height: 48, opacity: pressed ? .6 : 1 }]}>
    <Text style={{ color: c.ink, fontWeight: '600', fontSize: 16 }}>{step < 0 ? '−10' : '+10'}</Text>
  </Pressable>
  return <View style={[c.card, { gap: 4 }]}>
    <View style={row}>
      <Line active={playing} accent={c.accent}/>
      <Text numberOfLines={1} style={{ color: c.ink, fontWeight: '600', fontSize: 17, flex: 1 }}>{title}</Text>
      <Text style={{ color: c.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>{stamp(current)} / {stamp(total)}</Text>
    </View>
    <View {...keys} accessible role="slider" accessibilityLabel="Audio position" tabIndex={total ? 0 : -1}
      aria-valuenow={current} aria-valuemin={0} aria-valuemax={total} aria-disabled={!total}
      aria-valuetext={stamp(current) + ' of ' + stamp(total)}
      accessibilityValue={{ min: 0, max: Math.ceil(total), now: Math.floor(current), text: stamp(current) }}
      accessibilityActions={[{name: 'increment'}, {name: 'decrement'}]}
      onAccessibilityAction={e => onSeek(clamp(current + (e.nativeEvent.actionName === 'increment' ? 1 : -1)))}
      onLayout={e => { width.current = e.nativeEvent.layout.width }}
      onStartShouldSetResponder={() => total > 0}
      onResponderGrant={e => scrub(at(e.nativeEvent.locationX))}
      onResponderMove={e => scrub(at(e.nativeEvent.locationX))}
      onResponderRelease={e => { onSeek(at(e.nativeEvent.locationX)); scrub(null) }}
      onResponderTerminate={() => scrub(null)}
      style={[{ height: 44, justifyContent: 'center', borderRadius: c.radius, outlineColor: c.ink },
        Platform.OS === 'web' && ({ cursor: 'ew-resize', touchAction: 'pan-y' } as object)]}>
      <View pointerEvents="none" style={{ height: 5, borderRadius: 4, backgroundColor: c.soft }}>
        <View style={{ height: 5, borderRadius: 4, backgroundColor: c.accent, width: (percent + '%') as DimensionValue }} />
        {total > 0 && <View style={{
          width: 10, height: 10, position: 'absolute', top: -2.5, marginLeft: -5, borderRadius: 5,
          backgroundColor: c.accent, left: (percent + '%') as DimensionValue,
        }} />}
      </View>
    </View>
    <View style={[row, { justifyContent: 'center', gap: 14 }]}>
      {skip(-10)}
      <Pressable role="button" accessibilityLabel={playing ? 'Pause' : 'Play'} onPress={onToggle}
        style={({ pressed }) => [center, row, { width: 54, height: 54, borderRadius: 27, gap: 4, backgroundColor: c.ink, opacity: pressed ? .7 : 1 }]}>
        {playing ? [0,1].map(i => <View key={i} style={{ width: 5, height: 17, backgroundColor: c.surface, borderRadius: 2 }}/>) :
          <View style={{ marginLeft: 4, borderLeftWidth: 14, borderLeftColor: c.surface, borderTopWidth: 9, borderBottomWidth: 9, borderBottomColor: 'transparent', borderTopColor: 'transparent' }}/>}
      </Pressable>
      {skip(10)}
    </View>
  </View>
}

// This timer demonstrates the controls. Bind onToggle and onSeek to your audio engine.
export function Example(theme: Theme = {}) {
  const [playing, play] = React.useState(false)
  const [elapsed, seek] = React.useState(12)
  React.useEffect(() => {
    if (elapsed >= 32) { play(false); return }
    if (!playing) return
    const id = setTimeout(() => seek(n => Math.min(n + 1, 32)), 1000)
    return () => clearTimeout(id)
  }, [playing, elapsed])
  return <AudioPlayer {...theme} title="Bloom" elapsed={elapsed} duration={32} playing={playing}
    onSeek={seek} onToggle={() => { if (elapsed >= 32) seek(0); play(!playing) }}/>
}
