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
// https://riffui.com/components/autocomplete/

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

type MenuProps = {
  color: ReturnType<typeof palette>
  items: readonly string[]
  active: number
  selected: string
  onPick: (item: string) => void
}

function Menu({ color: c, items, selected, active, onPick }: MenuProps) {
  const list = useRef<ScrollView>(null)
  useEffect(() => {
    list.current?.scrollTo({ y: Math.max(0, active - 1) * 44, animated: false })
  }, [active])
  return (
    <View style={[s.panel, { backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line }]}>
      {items.length === 0 && (
        <Text accessibilityLiveRegion="polite" style={[s.small, { color: c.muted, padding: 10 }]}>No matches</Text>
      )}
      <ScrollView
        ref={list} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always" nestedScrollEnabled
        style={{ maxHeight: 176, flexGrow: 0 }}
      >
        {items.map((item, index) => {
          const picked = item === selected
          return (
            <Pressable
              key={item} role="button" aria-pressed={picked}
              onPress={() => onPick(item)}
              style={({ pressed, hovered }: TouchState) => [s.choice, {
                backgroundColor: pressed || hovered || active === index ? c.soft : 'transparent',
                borderRadius: Math.max(0, c.radius - 4),
              }]}
            >
              <Text numberOfLines={1} style={[s.value, s.fill, { color: c.text }]}>{item}</Text>
              {picked && <View style={[s.tick, { borderColor: c.text }]} />}
              {!picked && active === index && <View style={[s.dot, { backgroundColor: c.accent }]} />}
            </Pressable>
          )
        })}
      </ScrollView>
    </View>
  )
}

export type AutocompleteProps = Theme & {
  label: string
  value: string
  onChange: (text: string) => void
  options: readonly string[]
  placeholder?: string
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

export function Autocomplete({ label, value, options, onChange, placeholder = 'Search…', ...theme }: AutocompleteProps) {
  const anchor = useRef<View>(null)
  const c = palette(theme)
  const input = useRef<TextInput>(null)
  const [open, toggle] = useState(false)
  const [active, point] = useState(-1)
  const query = value
  const reveal = useReveal(open)
  const term = query.trim().toLowerCase()
  const matches = term ? options.filter(item => item.toLowerCase().includes(term)) : options
  function choose(item: string) {
    onChange(item)
    close()
  }
  function close() {
    toggle(false)
    point(-1)
    input.current?.blur()
  }
  return (
    <View ref={anchor} style={[s.root, {zIndex: open ? 50 : 0}]}>
      <Text style={[s.label, { color: c.text }]}>{label}</Text>
      <View style={[s.inputRow, {
        boxShadow: open ? '0 0 0 3px ' + c.text + '1c' : undefined,
        borderColor: open ? c.focus : c.input, borderRadius: c.radius, backgroundColor: c.surface,
      }]}>
        <View aria-hidden style={[s.lens, { borderColor: c.muted }]}>
          <View style={[s.handle, { backgroundColor: c.muted }]} />
        </View>
        <TextInput
          ref={input}
          accessibilityLabel={label}
          onFocus={() => toggle(true)}
          onBlur={() => {
            if (Platform.OS !== 'web') setTimeout(() => { if (!input.current?.isFocused()) close() }, 140)
          }}
          value={value}
          onChangeText={text => { onChange(text); point(-1); toggle(true) }}
          placeholder={placeholder}
          placeholderTextColor={c.muted}
          autoCorrect={false}
          selectionColor={c.accent}
          style={[s.input, { outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent', color: c.text }]}
          onKeyPress={event => {
            const key = event.nativeEvent.key
            if (key === 'Escape') close()
            if ((key === 'ArrowDown' || key === 'ArrowUp') && matches.length) {
              event.preventDefault()
              toggle(true)
              const direction = key === 'ArrowDown' ? 1 : -1
              point(prev => prev === -1 && direction === -1
                ? matches.length - 1
                : (prev + direction + matches.length) % matches.length)
            }
          }}
          onSubmitEditing={() => {
            const item = matches[active]
            if (item !== undefined) choose(item)
            else close()
          }}
        />
        <Pressable
          role="button" aria-expanded={open}
          accessibilityLabel={open ? 'Close suggestions' : 'Show suggestions'}
          onPress={() => { if (open) close(); else input.current?.focus() }}
          style={({ pressed, hovered }: TouchState) => [s.iconButton, { opacity: pressed ? 0.55 : hovered ? 0.86 : 1 }]}
        >
          <View style={[s.arrow, {
            borderColor: c.muted, transform: [{ rotate: open ? '-45deg' : '135deg' }],
          }]} />
        </Pressable>
      </View>
      {open && (
        <FloatingPanel anchor={anchor} radius={c.radius} dismiss={close} editable>
          <Animated.View style={reveal}>
            <Menu color={c} items={matches} selected={value} active={active} onPick={choose} />
          </Animated.View>
        </FloatingPanel>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [city, edit] = useState('San')
  return (
    <Autocomplete
      {...theme}
      label="Destination"
      value={city}
      onChange={edit}
      options={['San Diego', 'San Francisco', 'San José', 'Lisbon', 'Tokyo']}
    />
  )
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  value: { fontSize: 15, fontWeight: '500', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  inputRow: { minHeight: 50, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, fontSize: 16 },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  panel: { padding: 5, borderWidth: 1, gap: 2 },
  choice: { minHeight: 44, paddingVertical: 8, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 7 },
  tick: { width: 7, height: 13, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '45deg' }], marginBottom: 3, marginRight: 5 },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
  dot: { width: 6, height: 6, borderRadius: 4 },
  lens: { width: 15, height: 15, borderWidth: 2, borderRadius: 8, marginLeft: 14, marginBottom: 2 },
  handle: { width: 7, height: 2, borderRadius: 2, position: 'absolute', right: -6, bottom: -3, transform: [{ rotate: '45deg' }] },
})
