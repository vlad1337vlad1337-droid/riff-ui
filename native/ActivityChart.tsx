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
// https://riffui.com/components/activity-chart/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

type Reading = { label: string; value: number }
export type ActivityChartProps = Theme & {
  data: readonly Reading[]
  unit: string
  selected: number
  onSelect: (index: number) => void
  period?: string
  onPeriodChange?: () => void
}

function Bar({ ratio, active, allowed, accent, dark, radius }: {
  ratio: number; active: boolean; allowed: boolean; accent: string; dark: boolean; radius: number
}) {
  const [level] = React.useState(() => new Animated.Value(ratio))
  const [emphasis] = React.useState(() => new Animated.Value(+active))
  React.useEffect(() => {
    if (!allowed) { level.setValue(ratio); return }
    const anim = Animated.timing(level, {
      toValue: ratio, easing: Easing.out(Easing.cubic), duration: 390, useNativeDriver: Platform.OS !== 'web',
    })
    anim.start()
    return () => anim.stop()
  }, [level, ratio, allowed])
  React.useEffect(() => {
    if (!allowed) { emphasis.setValue(+active); return }
    const anim = Animated.timing(emphasis, {
      toValue: +active, easing: Easing.out(Easing.cubic), duration: 210, useNativeDriver: Platform.OS !== 'web',
    })
    anim.start()
    return () => anim.stop()
  }, [active, emphasis, allowed])
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.bar, {
        overflow: 'hidden', borderRadius: Math.min(radius, 6),
        transform: [
          {translateY: level.interpolate({inputRange: [0, 1], outputRange: [46, 0]})},
          {scaleY: level},
          {scaleX: emphasis.interpolate({inputRange: [0, 0.6, 1], outputRange: [0.94, 1.07, 1]})},
        ],
      }]}>
        <Animated.View style={[StyleSheet.absoluteFill, {
          backgroundColor: accent,
          opacity: emphasis.interpolate({ inputRange: [0, 1], outputRange: [dark ? 0.46 : 0.32, 1] }),
        }]} />
        <View style={{ width: '100%', height: 5, backgroundColor: accent }} />
      </Animated.View>
    </View>
  )
}

export function ActivityChart({
  data, unit, selected, onSelect, period, onPeriodChange, accent = '#ff5425', dark = false, radius = 14,
}: ActivityChartProps) {
  const ink = dark ? '#fafafa' : '#171717'
  const muted = dark ? '#bcbcc2' : '#626266'
  const barColor = markColor(accent, dark)
  const borderColor = dark ? '#37373b' : '#e8e8eb'
  const active = data[selected] ? selected : 0
  const allowed = useMotionAllowed()
  const reading = data[active]
  const reveal = useReveal(active + ':' + reading?.value, allowed)
  const values = data.map(d => Number.isFinite(d.value) ? Math.max(0, d.value) : 0)
  const max = Math.max(1, ...values)
  const periodLabel = <Text style={{ color: muted, fontSize: 12, fontWeight: '500' }}>{period}</Text>
  return (
    <View style={[styles.card, {
      backgroundColor: dark ? '#1e1e21' : '#fff', borderColor, borderRadius: radius,
    }]}>
      <View style={styles.heading}>
        <View aria-hidden style={styles.mark}>
          {[10, 18, 13].map((height,i) => <View key={height} style={{
            height, width: 4, marginTop: [7,0,-4][i], borderRadius: 3, backgroundColor: barColor,
          }} />)}
        </View>
        <Text style={[styles.title, { color: ink }]}>Activity</Text>
        {period && (onPeriodChange ? (
          <Pressable role="button" accessibilityLabel={'Activity period, ' + period + '. Change period'}
            onPress={onPeriodChange} style={({pressed})=>[styles.period,{opacity:pressed?0.65:1}]}>
            <View style={[styles.chip, {backgroundColor:dark?'#2c2c30':'#f5f5f7',borderRadius:Math.min(radius,9)}]}>
              {periodLabel}
              <View aria-hidden style={styles.chevrons}>
                <View style={[styles.chevron,{borderColor:muted,transform:[{rotate:'-45deg'}]}]}/>
                <View style={[styles.chevron,{borderColor:muted,transform:[{rotate:'135deg'}]}]}/>
              </View>
            </View>
          </Pressable>
        ) : periodLabel)}
      </View>
      {reading ? <>
        <View style={styles.summary}>
          <Animated.Text accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit style={[styles.total, {
            color: ink, opacity: reveal.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
          }]}>
            {values[active]!.toLocaleString('en-US')} <Text style={[styles.unit, { color: muted }]}>{unit}</Text>
          </Animated.Text>
          <Text style={{color:muted,fontSize:12,fontWeight:'500'}}>{reading.label.slice(0,3)}</Text>
        </View>
        <View role="radiogroup" accessibilityLabel="Activity by day" style={styles.plot}>
          {[0, 46, 92].map(top => (
            <View aria-hidden key={top} style={[styles.rule, { top, backgroundColor: borderColor }]} />
          ))}
          {data.map((item, index) => {
            const chosen = index === active
            return (
              <Pressable key={index} role="radio" aria-checked={chosen}
                accessibilityLabel={item.label + ', ' + values[index] + ' ' + unit}
                onPress={() => onSelect(index)}
                style={({ pressed }) => [styles.column, { opacity: pressed ? 0.7 : 1 }]}>
                <Bar active={chosen} ratio={Math.max(0.022, values[index]! / max)}
                  allowed={allowed} accent={barColor} dark={dark} radius={radius} />
                <Text style={{ color: chosen ? ink : muted, fontSize: 12, fontWeight: chosen ? '800' : '500' }}>
                  {item.label.slice(0, 1)}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </> : <Text style={{ color: muted, paddingVertical: 20 }}>No activity recorded</Text>}
    </View>
  )
}

const labels = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
const weeks = [
  [4302,6854,5040,8432,6100,7430,3730],
  [6524,3890,7811,6428,5000,6035,4200],
].map(week=>week.map((value,i)=>({label:labels[i]!, value})))

export function Example(theme: Theme = {}) {
  const [index, select] = React.useState(3)
  const [last, setLast] = React.useState(false)
  return <ActivityChart {...theme} data={weeks[+last]!} unit="steps" selected={index} onSelect={select}
    period={last ? 'Last week' : 'This week'} onPeriodChange={()=>setLast(v=>!v)} />
}

const styles = StyleSheet.create({
  card: { alignSelf: 'center', width: '100%', maxWidth: 340, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 16, borderWidth: 1 },
  heading: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  mark: { flexDirection: 'row', alignItems: 'center', gap: 2, marginRight: 7, marginLeft: 2, transform:[{skewX:'-18deg'}] },
  title: { flex: 1, fontWeight: '600', letterSpacing: -0.5, fontSize: 16 },
  period: { minHeight: 44, justifyContent: 'center' },
  chip: { paddingVertical: 6, paddingHorizontal: 8, flexDirection:'row', gap:6, alignItems:'center' },
  chevrons: { width: 7, alignItems:'center', justifyContent:'center' },
  chevron: {width:5,height:5,borderRightWidth:1.3,borderTopWidth:1.3},
  summary: { flexDirection: 'row', alignItems: 'baseline', gap:4, marginTop: 2 },
  total: { flex: 1, fontSize: 32, fontWeight: '700', letterSpacing: -1.3, fontVariant:['tabular-nums'] },
  unit: { fontSize: 14, fontWeight: '400', letterSpacing: -0.3 },
  plot: { flexDirection: 'row', marginTop: 16 },
  rule: { position: 'absolute', left: 0, right: 0, height: 1 },
  column: { flex: 1, alignItems: 'center' },
  track: { height: 92, width: '100%', marginBottom: 8, justifyContent: 'flex-end', alignItems: 'center' },
  bar: { height: 92, width: '64%', maxWidth: 24 },
})
