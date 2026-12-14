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
// https://riffui.com/components/speech-input/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  const ink = dark ? '#fafafa' : '#171717'
  const muted = dark ? '#bcbcc2' : '#62626a'
  const soft = dark ? '#343437' : '#f3f3f5'
  const surface = dark ? '#202023' : '#ffffff'
  const card = {
    backgroundColor: surface, borderColor: dark ? '#39393e' : '#e5e5ea', borderWidth: 1,
    alignSelf: 'center', width: '100%', maxWidth: 308, padding: 16, gap: 12, borderRadius: radius,
  } as const
  return { ink, muted, soft, surface, accent, card, radius }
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
export type SpeechInputProps = Theme & {
  text: string
  recording: boolean
  placeholder: string
  onToggle: () => void
  onSend: (text: string) => void
  onClear: () => void
}

export function SpeechInput({ text, recording, placeholder, onToggle, onSend, onClear, ...theme }: SpeechInputProps) {
  const c = palette(theme)
  const ready = !recording && Boolean(text.trim())
  const canClear = recording || Boolean(text)
  return <View style={c.card}>
    <View style={row}>
      <Line active={recording} accent={c.accent}/>
      <Text style={{ fontSize: 13, color: c.muted }}>{recording ? 'Listening…' : ready ? 'Transcript' : 'Voice input'}</Text>
    </View>
    <Text style={{ color: text ? c.ink : c.muted, minHeight: 66, fontSize: 16, lineHeight: 22 }}>{text || placeholder}</Text>
    <View style={row}>
      <Pressable role="button" onPress={onClear} disabled={!canClear} style={({ pressed }) => [center, {
        minHeight: 48, paddingHorizontal: 10, borderRadius: c.radius, outlineColor: c.ink,
        backgroundColor: canClear ? c.soft : 'transparent', opacity: pressed ? .75 : 1 }]}>
        <Text style={{ color: canClear ? c.ink : c.muted, fontSize: 14 }}>Clear</Text>
      </Pressable>
      <Pressable role="button" onPress={ready ? () => onSend(text) : onToggle}
        style={({ pressed }) => [center, { backgroundColor: c.ink, borderRadius: c.radius, flex: 1, minHeight: 48, opacity: pressed ? .75 : 1 }]}>
        <Text style={{ color: c.surface, fontWeight: '600', fontSize: 15 }}>{ready ? 'Send' : recording ? 'Stop' : 'Start'}</Text>
      </Pressable>
    </View>
  </View>
}

const sample = 'Add a reminder to call the design team tomorrow morning.'.split(' ')

// Supply your own speech recognition and permission flow in the host app.
// This example uses a timer, with no microphone access or network calls.
export function Example(theme: Theme = {}) {
  const [recording, set] = React.useState(false)
  const [length, update] = React.useState(0)
  const [sent, submit] = React.useState('')
  React.useEffect(() => {
    if (!recording) return
    if (length >= sample.length) { set(false); return }
    const timer = setTimeout(() => update(n => n + 1), 300)
    return () => clearTimeout(timer)
  }, [recording, length])
  return <View style={{ width: '100%', maxWidth: 308, gap: 8 }}>
    <Text accessibilityLiveRegion="polite" numberOfLines={1} style={{ color: palette(theme).muted, fontSize: 13 }}>
      {sent ? 'Draft saved · ' + sent : 'Sample transcript'}
    </Text>
    <SpeechInput {...theme} text={sample.slice(0, length).join(' ')} recording={recording} placeholder="Try a voice prompt"
      onToggle={() => { submit(''); set(!recording) }}
      onClear={() => { set(false); update(0) }}
      onSend={text => { submit(text); update(0) }}/>
  </View>
}
