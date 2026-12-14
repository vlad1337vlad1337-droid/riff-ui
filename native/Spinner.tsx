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

// Category: Feedback
// https://riffui.com/components/spinner/

import { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform, ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Access the platform preference after mount so SSR and the first render match.
function useReducedMotion() {
  const [reduced, setReduced] = useState(true)
  useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener?: (name: string, fn: () => void) => void
        removeEventListener?: (name: string, fn: () => void) => void
      }
      const media = (globalThis as { matchMedia?: (query: string) => Media }).matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setReduced(media.matches)
      update()
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
    }
    let active = true
    const handle = (value: boolean) => { if (active) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', handle)
    AccessibilityInfo.isReduceMotionEnabled().then(handle, () => handle(true))
    return () => { active = false; sub.remove() }
  }, [])
  return reduced
}

export type SpinnerProps = Theme & {
  label?: string
  active?: boolean
  size?: 'small' | 'large'
}

export function Spinner({
  label = 'Loading', active = true, size = 'small',
  accent = '#ff5425', dark = false, radius = 14,
}: SpinnerProps) {
  const reduced = useReducedMotion()
  if (!active) return null
  return (
    <View
      accessible
      role="progressbar"
      accessibilityLabel={label}
      aria-busy
      style={[styles.panel, {
        borderRadius: radius, backgroundColor: dark ? '#29292c' : '#f5f5f6',
      }]}
    >
      <ActivityIndicator aria-hidden animating={!reduced} hidesWhenStopped={false} color={accent} size={size} />
      <Text style={[styles.label, { color: dark ? '#fafafa' : '#171717' }]}>{label}</Text>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [active, setActive] = useState(true)
  const color = theme.dark ? '#fafafa' : '#171717'
  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <View style={{ minHeight: 50, justifyContent: 'center' }}>
        {active ? <Spinner {...theme} label="Syncing files" /> : (
          <Text role="status" style={{ color, fontSize: 15 }}>Sync paused</Text>
        )}
      </View>
      <Pressable role="button" onPress={() => setActive(!active)}
        style={({ pressed }) => ({
          minHeight: 44, minWidth: 100, borderRadius: theme.radius ?? 14, alignItems: 'center',
          justifyContent: 'center', backgroundColor: color, opacity: pressed ? 0.8 : 1,
        })}>
        <Text style={{ color: theme.dark ? '#171717' : '#fff', fontSize: 14, fontWeight: '600' }}>
          {active ? 'Pause' : 'Resume'}
        </Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  panel: {
    alignSelf: 'center', alignItems: 'center', flexDirection: 'row',
    paddingHorizontal: 18, paddingVertical: 14, gap: 11,
  },
  label: { flexShrink: 1, fontSize: 15, fontWeight: '500', letterSpacing: -0.2 },
})
