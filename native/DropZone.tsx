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
// https://riffui.com/components/drop-zone/

import { useEffect, useRef, useState, createElement } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

export type PickedFile = {
  name: string
  size: number
  type?: string
  uri?: string
  blob?: Blob
}

type DropEvent = {
  preventDefault(): void
  currentTarget: {contains(node: unknown): boolean}
  relatedTarget: unknown
  dataTransfer: { files: ArrayLike<Blob & {name: string}> }
}

function describeSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

export type DropZoneProps = Theme & {
  label: string
  file?: PickedFile
  onChange: (file: PickedFile | null) => void
  onBrowse?: () => Promise<PickedFile | null>
  maxBytes?: number
}

export function DropZone({ label, file, onChange, onBrowse, maxBytes, ...theme }: DropZoneProps) {
  const c = palette(theme)
  const [hover, setHover] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, showError] = useState('')
  const input = useRef<{ click(): void } | null>(null)
  const motion = useReveal(file?.name || 'empty')
  function choose(candidate: PickedFile) {
    if (maxBytes !== undefined && candidate.size > maxBytes) {
      return showError('Choose a file up to ' + describeSize(maxBytes) + '.')
    }
    showError('')
    onChange(candidate)
  }
  function chooseWeb(files?: ArrayLike<Blob & { name: string }> | null) {
    if (!files?.length) return
    if (files.length > 1) return showError('Choose one file at a time.')
    const blob = files[0]
    choose({ name: blob.name, size: blob.size, type: blob.type, blob })
  }
  async function browse() {
    if (Platform.OS === 'web') return input.current?.click()
    if (!onBrowse || busy) return
    setBusy(true)
    try {
      const result = await onBrowse()
      if (result) choose(result)
    } catch {
      showError('Could not open this file. Try another one.')
    } finally { setBusy(false) }
  }
  const content = (
    <Animated.View style={[motion, {gap: 7}]}>
      <Pressable role="button" disabled={busy || (Platform.OS !== 'web' && !onBrowse)}
        accessibilityHint={file ? 'Replace this file' : 'Choose a local file'} onPress={browse}
        style={({ pressed, hovered }: TouchState) => [s.center, {gap: 8, minHeight: 142, borderRadius: c.radius + 6, padding: 14,
          borderWidth: 1.5, borderColor: hover ? c.accent : c.input, borderStyle: hover ? 'solid' : 'dashed',
          backgroundColor: hover || pressed || hovered ? c.soft : c.surface }]}>
        <View aria-hidden style={[s.center, {width: 46, height: 46, backgroundColor: c.soft, borderRadius: c.radius}]}>
          <View style={[s.center, {width: 23, height: 28, borderRadius: 5, borderWidth: 2, borderColor: c.text}]}>
            {file ? <View style={[s.chipTick, {borderColor: c.text}]} /> : (
              <>
                <View style={[s.stroke, {backgroundColor: c.text}]} />
                <View style={[s.stroke, s.vertical, {backgroundColor: c.text}]} />
              </>
            )}
          </View>
          <View style={{position: 'absolute', width: 10, height: 10, bottom: 6, right: 7, borderRadius: 5, backgroundColor: c.accent}} />
        </View>
        <Text numberOfLines={2} style={[s.label, {color: c.text, textAlign: 'center', maxWidth: '100%'}]}>
          {busy ? 'Opening…' : hover ? 'Release to add file' : file?.name || label}
        </Text>
        <Text style={[s.small, {color: c.muted, textAlign: 'center'}]}>
          {file ? describeSize(file.size) + ' · Tap to replace' : Platform.OS === 'web' ? 'Drag here or browse' : 'Tap to choose'}
        </Text>
      </Pressable>
      {!!error && <Text role="alert" style={[s.small, {color: c.danger}]}>{error}</Text>}
      {!file && !error && maxBytes !== undefined && (
        <Text style={[s.small, {color: c.muted, textAlign: 'center'}]}>Local only · Up to {describeSize(maxBytes)}</Text>
      )}
      {!!file && (
        <Pressable role="button" onPress={() => { showError(''); onChange(null) }}
          style={({ pressed, hovered }: TouchState) => [s.action, {opacity: pressed ? 0.72 : hovered ? 0.86 : 1, backgroundColor: c.soft, borderRadius: c.radius}]}>
          <Text style={[s.label, {color: c.text}]}>Remove file</Text>
        </Pressable>
      )}
    </Animated.View>
  )
  if (Platform.OS !== 'web') return <View style={s.root}>{content}</View>
  // The browser file remains local. The caller decides how to handle it.
  return createElement('div', {
    style: { width: '100%', maxWidth: 286, alignSelf: 'center', minHeight: 193 },
    onDragEnter: (e: DropEvent) => { e.preventDefault(); setHover(true) },
    onDragOver: (e: DropEvent) => { e.preventDefault(); setHover(true) },
    onDragLeave: (e: DropEvent) => { if (!e.currentTarget.contains(e.relatedTarget)) setHover(false) },
    onDrop: (e: DropEvent) => { e.preventDefault(); setHover(false); chooseWeb(e.dataTransfer.files) },
  }, content, createElement('input', {
    type: 'file', hidden: true, 'aria-label': label,
    ref: (node: {click(): void} | null) => { input.current = node },
    onChange: (e: { currentTarget: {files: ArrayLike<Blob & {name: string}> | null; value: string} }) => {
      chooseWeb(e.currentTarget.files)
      e.currentTarget.value = ''
    },
  }))
}

export function Example(theme: Theme = {}) {
  const [file, setFile] = useState<PickedFile | undefined>()
  return (
    <DropZone {...theme} label={Platform.OS === 'web' ? 'Choose a file' : 'Use sample file'}
      file={file} onChange={next => setFile(next ?? undefined)} maxBytes={5 * 1024 * 1024}
      onBrowse={async () => ({ name: 'Sample.txt', type: 'text/plain', size: 12 })} />
  )
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  vertical: { position: 'absolute', transform: [{ rotate: '90deg' }] },
  action: { paddingVertical: 9, paddingHorizontal: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  chipTick: { width: 6, height: 11, borderRightWidth: 2, borderBottomWidth: 2, transform: [{rotate:'45deg'}], marginBottom: 3 },
  stroke: { width: 9, height: 2, borderRadius: 2 },
})
