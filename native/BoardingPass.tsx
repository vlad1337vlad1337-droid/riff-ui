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
// https://riffui.com/components/boarding-pass/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }
type Airport = { code: string; city: string }

export type BoardingPassProps = Theme & {
  carrier: string
  flight: string
  from: Airport
  to: Airport
  date: string
  duration: string
  gate: string
  seat: string
  passenger: string
  boarding: string
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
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

// A black or white foreground always reaches 4.5:1 on a solid six-digit hex color.
function foreground(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => {
    const s = parseInt(hex.slice(i, i + 2), 16) / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

// Two mirrored dotted arcs and a tiny aircraft drawn with native views.
function Route({ color, ink }: { color: string; ink: string }) {
  return (
    <View aria-hidden style={s.route}>
      {[-1, 1].map(side => (
        <View key={side} style={{ flex: 1, transform: [{ scaleX: -side }] }}>
          {Array.from({ length: 8 }, (_, i) => (
            <View key={i} style={{
              position: 'absolute', backgroundColor: ink, borderRadius: 2,
              width: i === 0 ? 5 : 2, height: i === 0 ? 5 : 2, opacity: i === 0 ? 1 : 0.4,
              left: (i * 10) + '%' as `${number}%`, top: 8 + 14 * ((10 - i) / 10) ** 2,
            }} />
          ))}
        </View>
      ))}
      <View style={s.plane}>
        <View style={[s.fuselage, { backgroundColor: color }]} />
        {[-1, 1].map(side => (
          <React.Fragment key={side}>
            <View style={[s.wing, {
              top: side > 0 ? 10 : 0, backgroundColor: color, transform: [{ rotate: (side * 32) + 'deg' }],
            }]} />
            <View style={[s.tail, {
              top: side > 0 ? 11 : 5, backgroundColor: color, transform: [{ rotate: (side * 28) + 'deg' }],
            }]} />
          </React.Fragment>
        ))}
      </View>
    </View>
  )
}

// Decorative bars only. These widths never encode any passenger information.
const bars = '1231214111311231122324111312214111321421113122'
function Barcode({ ink }: { ink: string }) {
  return (
    <View aria-hidden style={s.barcode}>
      {bars.split('').map((width, index) => (
        <View key={index} style={{
          backgroundColor: ink, flex: Number(width), marginRight: index % 4 === 1 ? 2 : 1,
        }} />
      ))}
    </View>
  )
}

export function BoardingPass({
  carrier, flight, from, to, date, duration, gate, seat, passenger, boarding,
  expanded, onExpandedChange, accent = '#ff5425', dark = false, radius = 14,
}: BoardingPassProps) {
  const allowed = useMotionAllowed()
  const [height, setHeight] = React.useState(54)
  const [progress] = React.useState(() => new Animated.Value(expanded ? 1 : 0))
  React.useEffect(() => {
    const toValue = expanded ? 1 : 0
    if (!allowed) {
      progress.setValue(toValue)
      return
    }
    const animation = Animated.timing(progress, {
      toValue, duration: expanded ? 255 : 195, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [expanded, allowed, progress])

  const ink = dark ? '#fafafa' : '#171717'
  const muted = dark ? '#c1c1c1' : '#636363'
  const line = dark ? '#404040' : '#e5e5e5'
  const surface = dark ? '#202020' : '#fff'
  const header = foreground(accent)
  const body = { backgroundColor: surface, borderColor: line, borderWidth: 1 }
  const description = carrier + ', ' + flight + ', ' + from.city + ' to ' + to.city + ', ' + duration +
    ', ' + date + ', gate ' + gate + ', seat ' + seat + '. Sample pass. ' +
    (expanded ? passenger + ', boarding at ' + boarding + '. Hide details' : 'Show details')
  const field = (label: string, value: string, align: 'left' | 'center' | 'right', flex = 1) => (
    <View style={{ flex }}>
      <Text style={[s.small, { color: muted, textAlign: align }]}>{label}</Text>
      <Text style={[s.value, { color: ink, textAlign: align }]}>{value}</Text>
    </View>
  )
  return (
    <Pressable
      role="button" accessibilityLabel={Platform.OS === 'web' ? undefined : description}
      aria-expanded={expanded} accessibilityState={{ expanded }}
      onPress={() => onExpandedChange(!expanded)}
      style={({ pressed }) => [s.pass, { borderRadius: radius, opacity: pressed ? 0.91 : 1 }]}
    >
      <View style={[s.header, {
        backgroundColor: accent, borderTopLeftRadius: radius, borderTopRightRadius: radius,
      }]}>
        <View aria-hidden style={s.rings}>
          {Array.from({ length: 15 }, (_, i) => (
            <View key={i} style={[s.ring, { left: i * 6, borderColor: header }]} />
          ))}
        </View>
        <View aria-hidden style={s.mark}>
          {[11, 18, 14].map((h, i) => (
            <View key={i} style={{ height: h, width: 4, borderRadius: 3, backgroundColor: header }} />
          ))}
        </View>
        <Text style={[s.carrier, { color: header }]}>{carrier}</Text>
        <Text style={[s.flight, { color: header }]}>{flight}</Text>
      </View>
      <View style={[s.body, body]}>
        <View style={s.row}>
          <Text style={[s.code, { color: ink }]}>{from.code}</Text>
          <Route color={accent} ink={ink} />
          <Text style={[s.code, { color: ink }]}>{to.code}</Text>
        </View>
        <View style={[s.row, { marginTop: 1, marginBottom: 16 }]}>
          {[from.city, duration, to.city].map((label, i) => (
            <Text key={i} style={[s.small, {
              color: muted, flex: 1, textAlign: i === 1 ? 'center' : i === 0 ? 'left' : 'right',
            }]}>{label}</Text>
          ))}
        </View>
        <View style={s.row}>
          {field('Date', date, 'left')}
          {field('Gate', gate, 'center')}
          {field('Seat', seat, 'right')}
        </View>
        <Animated.View aria-hidden={!expanded} style={{
          height: progress.interpolate({ inputRange: [0, 1], outputRange: [0, height] }),
          opacity: progress, overflow: 'hidden',
        }}>
          <View style={[s.row, s.extra]} onLayout={e => setHeight(e.nativeEvent.layout.height)}>
            {field('Passenger', passenger, 'left', 2)}
            {field('Boarding', boarding, 'right')}
          </View>
        </Animated.View>
      </View>
      <View aria-hidden style={[s.seam, { backgroundColor: surface }]}>
        {Array.from({ length: 26 }, (_, i) => (
          <View key={i} style={{ width: '2.1%', height: 1, backgroundColor: muted, opacity: 0.52 }} />
        ))}
      </View>
      <View style={[s.stub, body, { borderBottomLeftRadius: radius, borderBottomRightRadius: radius }]}>
        <Barcode ink={ink} />
        <View style={[s.row, { marginTop: 7 }]}>
          <Text style={[s.small, { color: muted, flex: 1 }]}>Sample pass</Text>
          <Text style={[s.small, { color: ink, fontWeight: '600' }]}>{expanded ? 'Hide details' : 'Details'}</Text>
          <Animated.View style={[s.arrow, {
            borderColor: ink,
            transform: [{ rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '225deg'] }) }],
          }]} />
        </View>
      </View>
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const [expanded, setExpanded] = React.useState(false)
  return (
    <BoardingPass
      {...theme} carrier="Riff Air" flight="RF 218"
      from={{ code: 'LHR', city: 'London' }} to={{ code: 'JFK', city: 'New York' }}
      date="16 Jun" duration="7h 45m" gate="B12" seat="4A"
      passenger="Anna Cole" boarding="10:35"
      expanded={expanded} onExpandedChange={setExpanded}
    />
  )
}

const s = StyleSheet.create({
  pass: { width: '100%', maxWidth: 312, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', overflow: 'hidden', paddingHorizontal: 16, minHeight: 44 },
  rings: { position: 'absolute', opacity: 0.13, right: '22%', top: -76, width: 101, transform: [{ rotate: '29deg' }] },
  ring: { position: 'absolute', width: 100, height: 112, borderWidth: 1, borderRadius: 50 },
  mark: { flexDirection: 'row', gap: 2, alignItems: 'center', transform: [{ skewX: '-18deg' }], marginRight: 7 },
  carrier: { flex: 1, fontWeight: '800', letterSpacing: -0.5, fontSize: 16 },
  flight: { fontWeight: '600', fontSize: 13, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center' },
  body: { padding: 16, borderBottomLeftRadius: 11, borderBottomRightRadius: 11, borderBottomWidth: 0, borderTopWidth: 0 },
  code: { fontWeight: '700', fontSize: 30, letterSpacing: -1.5 },
  route: { flex: 1, height: 30, flexDirection: 'row', marginHorizontal: 5, overflow: 'hidden' },
  plane: { position: 'absolute', left: '50%', marginLeft: -12, top: 0, width: 24, height: 22 },
  fuselage: { position: 'absolute', top: 8.5, width: 24, height: 5, borderRadius: 4 },
  wing: { position: 'absolute', left: 10, width: 4, height: 12, borderRadius: 2 },
  tail: { position: 'absolute', left: 1, width: 2.5, height: 6, borderRadius: 1.25 },
  small: { fontSize: 12, fontWeight: '500', letterSpacing: -0.18 },
  value: { fontSize: 15, marginTop: 3, fontWeight: '700', letterSpacing: -0.4 },
  extra: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 12 },
  seam: { marginHorizontal: 11, flexDirection: 'row', justifyContent: 'space-between', marginVertical: -1, paddingVertical: 1 },
  stub: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12, borderTopLeftRadius: 11, borderTopRightRadius: 11, borderTopWidth: 0 },
  barcode: { flexDirection: 'row', height: 30, overflow: 'hidden' },
  arrow: { marginLeft: 8, width: 7, height: 7, borderRightWidth: 1.5, borderBottomWidth: 1.5, marginRight: 2 },
})
