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
// https://riffui.com/components/phone-number-field/

import { useLayoutEffect, type ReactNode, useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Modal, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius,
    text: dark ? '#f6f6f7' : '#171719',
    muted: dark ? '#c1c1c5' : '#606067',
    line: dark ? '#4a4a50' : '#dddddf',
    input: dark ? '#898991' : '#88888e',
    focus: dark ? '#d2d2d7' : '#46464a',
    surface: dark ? '#252527' : '#fff',
    soft: dark ? '#343438' : '#f1f1f3',
    danger: dark ? '#ffa8a2' : '#ad2921',
  }
}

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

function useReveal(key: string | number | boolean) {
  const reduced = useReducedMotion()
  const [progress] = useState(() => new Animated.Value(1))
  const previous = useRef(key)
  useEffect(() => {
    const changed = key !== previous.current
    previous.current = key
    if (!changed || reduced) return progress.setValue(1)
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 145, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [key, progress, reduced])
  return {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
  }
}

export type Country = { code: string; name: string }

const defaults: Country[] = [
  { code: '+1', name: 'US / Canada' },
  { code: '+44', name: 'United Kingdom' },
  { code: '+49', name: 'Germany' },
  { code: '+39', name: 'Italy' },
  { code: '+81', name: 'Japan' },
  { code: '+91', name: 'India' },
]

export type PhoneNumberFieldProps = Theme & {
  label: string
  value: string
  onChange: (digits: string) => void
  code: string
  onCodeChange: (code: string) => void
  countries?: readonly Country[]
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

export function PhoneNumberField({
  label, value, onChange, code, onCodeChange, countries = defaults, ...theme
}: PhoneNumberFieldProps) {
  const anchor = useRef<View>(null)
  const c = palette(theme)
  const [open, toggle] = useState(false)
  const [focused, focus] = useState(false)
  const reveal = useReveal(open)
  const limit = Math.max(1, 15 - code.replace(/\D/g, '').length)
  const digits = value.replace(/\D/g, '')
  function edit(text: string) {
    const national = text.startsWith(code) ? text.slice(code.length) : text
    onChange(national.replace(/\D/g, '').slice(0, limit))
  }
  return (
    <View ref={anchor} style={s.root}>
      <Text style={[s.label, { color: c.text }]}>{label}</Text>
      <View style={[s.inputRow, {
        boxShadow: focused || open ? '0 0 0 3px ' + c.text + '1c' : undefined,
        borderRadius: c.radius, borderColor: focused || open ? c.focus : c.input, backgroundColor: c.surface,
      }]}>
        <Pressable
          role="button" accessibilityLabel={'Calling code ' + code}
          aria-expanded={open} onPress={() => toggle(v => !v)}
          style={({ pressed, hovered }: TouchState) => [s.row, { opacity: pressed ? 0.65 : hovered ? 0.86 : 1, minHeight: 46, paddingHorizontal: 10, gap: 8 }]}
        >
          <Text style={[s.value, { color: c.text }]}>{code}</Text>
          <View style={[s.arrow, {
            borderColor: c.muted, transform: [{ rotate: open ? '-45deg' : '135deg' }],
          }]} />
        </Pressable>
        <View style={{ width: 1, height: 21, backgroundColor: c.line }} />
        <TextInput
          accessibilityLabel={label}
          keyboardType="phone-pad" autoComplete="tel-national"
          value={digits} onChangeText={edit}
          placeholder="Phone number" placeholderTextColor={c.muted}
          onFocus={() => { focus(true); toggle(false) }} onBlur={() => focus(false)}
          selectionColor={c.accent} style={[s.input, s.digits, { outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent', color: c.text }]}
        />
      </View>
      {open && (
        <FloatingPanel anchor={anchor} radius={c.radius} dismiss={() => toggle(false)}>
          <Animated.View style={[s.panel, reveal, {
            backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line,
          }]}>
            <ScrollView showsVerticalScrollIndicator={false} nestedScrollEnabled keyboardShouldPersistTaps="always" style={{ maxHeight: 176 }}>
              {countries.map(item => (
                <Pressable
                  key={item.code} role="button" aria-pressed={item.code === code}
                  onPress={() => {
                    onCodeChange(item.code)
                    toggle(false)
                  }}
                  style={({ pressed, hovered }: TouchState) => [s.choice, {
                    borderRadius: Math.max(0, c.radius - 4),
                    backgroundColor: pressed || hovered || item.code === code ? c.soft : 'transparent',
                  }]}
                >
                  <Text style={[s.value, s.fill, { color: c.text }]}>{item.name}</Text>
                  <Text style={[s.small, { color: c.muted }]}>{item.code}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </Animated.View>
        </FloatingPanel>
      )}
      {digits.length > limit && <Text role="alert" style={[s.small, { color: c.danger }]}>Too many digits for this prefix.</Text>}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [code, setCode] = useState('+1')
  const [number, edit] = useState('2025550142')
  return (
    <PhoneNumberField
      {...theme}
      label="Phone number"
      value={number}
      onChange={edit}
      code={code}
      onCodeChange={setCode}
    />
  )
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  value: { fontSize: 15, fontWeight: '500', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  inputRow: { minHeight: 50, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, fontSize: 16 },
  panel: { padding: 5, borderWidth: 1, gap: 2 },
  choice: { minHeight: 44, paddingVertical: 8, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 7 },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
})
