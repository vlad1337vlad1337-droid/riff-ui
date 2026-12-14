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

// Category: Inputs
// https://riffui.com/components/dropdown/

import { useState, useLayoutEffect, useRef, useEffect, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Modal, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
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
  const [reduced, setReduced] = useState(true)
  useEffect(() => {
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

function usePresence(open: boolean) {
  const reduced = useReducedMotion()
  const [mounted, mount] = useState(open)
  const [mix] = useState(() => new Animated.Value(open ? 1 : 0))
  useEffect(() => {
    if (reduced) {
      mix.setValue(open ? 1 : 0)
      mount(open)
      return
    }
    if (open) mount(true)
    const animation = Animated.timing(mix, {
      toValue: open ? 1 : 0, duration: open ? 185 : 125,
      easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start(({ finished }) => { if (!open && finished) mount(false) })
    return () => animation.stop()
  }, [mix, reduced, open])
  return { mounted, mix }
}

// Preserve the hue of thin indicators when the accent approaches the surface.
function indicatorColor(hex: string, darkSurface: boolean) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) return hex
  const channels = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  const level = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  const target = darkSurface ? Math.max(level, 0.26) : Math.min(level, 0.21)
  if (target === level) return hex
  const end = darkSurface ? 1 : 0
  return '#' + channels.map(n => {
    const linear = n + (end - n) * (target - level) / (end - level)
    const srgb = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

export type DropdownProps = Theme & {
  label: string
  options: readonly string[]
  value: string
  onChange: (option: string) => void
}

// Keep the file usable in mobile TypeScript projects without the DOM library.
type WebEvent = { key: string; target: unknown; preventDefault(): void; stopPropagation(): void }
type Watchable = {
  addEventListener(name: string, handler: (event: WebEvent) => void, capture?: boolean): void
  removeEventListener(name: string, handler: (event: WebEvent) => void, capture?: boolean): void
}
type Host = {
  ownerDocument: Watchable & {
    activeElement: unknown
    defaultView: Watchable & {
      innerHeight: number
      innerWidth: number
      visualViewport?: Watchable & {height: number; offsetTop: number}
      ResizeObserver?: new (fn: () => void) => {observe(node: Host): void; disconnect(): void}
    }
  }
  style: Record<string, string>
  offsetHeight: number
  setAttribute(name: string, value: string): void
  showPopover?(): void
  hidePopover?(): void
  matches(selector: string): boolean
  contains(node: unknown): boolean
  focus(): void
  querySelector(selector: string): Host | null
  querySelectorAll(selector: string): ArrayLike<Host>
  getBoundingClientRect(): {width: number; left: number; top: number; bottom: number}
}

// The browser top layer escapes clipped parents without a React DOM dependency.
// Phone pickers use a native modal; editable suggestions keep their keyboard.
function FloatingPanel({ anchor, dismiss, radius, children, editable = false }: {
  anchor: { current: View | null }
  dismiss: () => void
  radius: number
  children: ReactNode
  editable?: boolean
}) {
  const panel = useRef<View>(null)
  const close = useRef(dismiss)
  close.current = dismiss
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return
    const box = panel.current as unknown as Host
    const host = anchor.current as unknown as Host
    if (!box || !host) return
    const doc = host.ownerDocument
    const win = doc.defaultView
    if (!win) return
    // Position using the button and actual panel dimensions, flipping above if needed.
    Object.assign(box.style, {
      position: 'fixed', inset: 'auto', margin: '0', padding: '0', border: 'none',
      background: 'transparent', boxSizing: 'border-box', zIndex: '2147483000',
      overflow: 'auto', overscrollBehavior: 'contain', scrollbarWidth: 'none',
      boxShadow: '0 12px 32px rgb(0 0 0 / 16%), 0 2px 6px rgb(0 0 0 / 6%)',
    })
    if (typeof box.showPopover === 'function') {
      box.setAttribute('popover', 'manual')
      box.showPopover()
    }
    function position() {
      if (!win) return
      const rect = host.getBoundingClientRect()
      const view = win.visualViewport
      const top = view?.offsetTop ?? 0
      const bottom = top + (view?.height ?? win.innerHeight)
      const width = Math.min(rect.width, win.innerWidth - 24)
      const below = bottom - rect.bottom - 20
      const above = rect.top - top - 20
      const room = Math.max(100, above, below)
      box.style.width = width + 'px'
      box.style.maxHeight = room + 'px'
      const height = box.offsetHeight
      const y = below >= height || below >= above ? rect.bottom + 7 : rect.top - height - 7
      box.style.top = Math.max(top + 10, Math.min(bottom - height - 10, y)) + 'px'
      box.style.left = Math.max(12, Math.min(win.innerWidth - width - 12, rect.left)) + 'px'
    }
    position()
    function outside(e: WebEvent) {
      if (!host.contains(e.target) && !box.contains(e.target)) close.current()
    }
    function keyboard(e: WebEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        close.current()
        if (!editable) host.querySelector('[aria-expanded="true"]')?.focus()
        return
      }
      if (editable || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return
      const items = Array.from(box.querySelectorAll('[role="button"]:not([aria-disabled="true"]), [role="radio"]'))
      if (!items.length) return
      e.preventDefault()
      const index = items.findIndex(item => item === doc.activeElement)
      const delta = e.key === 'ArrowDown' ? 1 : -1
      items[index < 0 ? delta > 0 ? 0 : items.length - 1 : (index + delta + items.length) % items.length]?.focus()
    }
    const observer = win.ResizeObserver ? new win.ResizeObserver(position) : undefined
    observer?.observe(host)
    observer?.observe(box)
    doc.addEventListener('pointerdown', outside, true)
    doc.addEventListener('focusin', outside, true)
    doc.addEventListener('keydown', keyboard, true)
    win.addEventListener('scroll', position, true)
    win.addEventListener('resize', position)
    win.visualViewport?.addEventListener('resize', position)
    return () => {
      observer?.disconnect()
      doc.removeEventListener('pointerdown', outside, true)
      doc.removeEventListener('focusin', outside, true)
      doc.removeEventListener('keydown', keyboard, true)
      win.removeEventListener('scroll', position, true)
      win.removeEventListener('resize', position)
      win.visualViewport?.removeEventListener('resize', position)
      if (typeof box.hidePopover === 'function' && box.matches(':popover-open')) box.hidePopover()
    }
  }, [anchor, editable])
  if (Platform.OS === 'web') return (
    <View ref={panel} style={{ position: 'absolute', borderRadius: radius }}>{children}</View>
  )
  if (editable) return (
    <View style={{position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 6, zIndex: 50, elevation: 8}}>
      {children}
    </View>
  )
  return (
    <Modal visible transparent onRequestClose={dismiss} animationType="none">
      <View style={{ flex: 1, padding: 18, alignItems: 'center', justifyContent: 'center' }}>
        <Pressable role="button" accessibilityLabel="Close" onPress={dismiss}
          style={[StyleSheet.absoluteFillObject, { backgroundColor: '#0005' }]} />
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 312 }}>{children}</View>
      </View>
    </Modal>
  )
}

export function Dropdown({ label, options, value, onChange, ...theme }: DropdownProps) {
  const anchor = useRef<View>(null)
  const c = colors(theme)
  const signal = indicatorColor(c.accent, c.dark)
  const [open, show] = useState(false)
  const { mix, mounted } = usePresence(open)
  const keyboard = Platform.OS === 'web' ? {
    onKeyDown: (e: { key: string }) => { if (e.key === 'Escape') show(false) },
  } : {}
  return (
    <View ref={anchor} {...keyboard} style={{ width: '100%', maxWidth: 268, gap: 7 }}>
      <Text style={[s.small, { color: c.muted }]}>{label}</Text>
      <Pressable role="button" accessibilityLabel={label + ', ' + value} aria-expanded={open} onPress={() => show(!open)}
        style={({ pressed, hovered }: TouchState) => [s.item, {
          minHeight: 50, borderRadius: c.radius, outlineColor: c.ink, borderColor: open ? c.ink : c.line, borderWidth: 1,
          paddingHorizontal: 15, backgroundColor: pressed || hovered ? c.soft : c.surface,
        }]}>
        <Text style={[s.label, { flex: 1, color: c.ink }]}>{value}</Text>
        <Animated.View style={[s.chevron, { borderColor: signal, transform: [{
          rotate: mix.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '225deg'] }),
        }] }]} />
      </Pressable>
      {mounted && (
        <FloatingPanel anchor={anchor} radius={c.radius} dismiss={() => show(false)}>
          <Animated.View style={[s.card, {
            backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line, opacity: mix,
            transform: [{ translateY: mix.interpolate({ inputRange: [0, 1], outputRange: [-5, 0] }) }],
          }]}>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 200 }} contentContainerStyle={{ padding: 6 }}>
              {options.map(option => (
                <Pressable key={option} role="button" aria-pressed={option === value}
                  onPress={() => {
                    onChange(option)
                    show(false)
                  }}
                  style={({ pressed, hovered }: TouchState) => [s.item, { outlineColor: c.ink, outlineOffset: -2, backgroundColor: pressed || hovered || option === value ? c.soft : c.surface, borderRadius: c.radius * 0.7 }]}>
                  <Text style={[s.body, { color: c.ink, flex: 1 }]}>{option}</Text>
                  {value === option && <View style={[s.check, { borderColor: signal, marginRight: 4 }]} />}
                </Pressable>
              ))}
            </ScrollView>
          </Animated.View>
        </FloatingPanel>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [value, setValue] = useState('Studio · WAV')
  return <Dropdown {...theme} label="Export format" value={value}
    options={['Studio · WAV', 'Lossless · FLAC', 'Compact · MP3']} onChange={setValue} />
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 21 },
  small: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 6 },
  chevron: { width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '-45deg' }] },
  check: { width: 7, height: 12, borderRightWidth: 2, borderBottomWidth: 2, marginBottom: 3, transform: [{ rotate: '45deg' }] },
})
