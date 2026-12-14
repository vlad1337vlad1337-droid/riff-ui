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

// Category: Layout
// https://riffui.com/components/kanban/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'
import type { ViewStyle } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fbfbfb' : '#171717',
    muted: dark ? '#bcbcc2' : '#656568',
    surface: dark ? '#202022' : '#fff',
    soft: dark ? '#333335' : '#f3f3f5',
    line: dark ? '#3d3d40' : '#e8e8eb',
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
      // Defer OS preference changes so a page with many mounted previews can update safely.
      let timer: ReturnType<typeof setTimeout> | undefined
      const changed = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = setTimeout(update, 0)
      }
      media.addEventListener?.('change', changed)
      return () => { if (timer !== undefined) clearTimeout(timer); media.removeEventListener?.('change', changed) }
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
  const [amount] = useState(() => new Animated.Value(1))
  const prior = useRef(key)
  useEffect(() => {
    const changed = prior.current !== key
    prior.current = key
    if (reduced || !changed) {
      amount.setValue(1)
      return
    }
    amount.setValue(0)
    const anim = Animated.timing(amount, {
      toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    })
    anim.start()
    return () => anim.stop()
  }, [amount, key, reduced])
  return {
    opacity: amount.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
  }
}

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

// Keep the surrounding controls steady while text wraps or list items change.
function AutoHeight({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion()
  const [height] = useState(() => new Animated.Value(0))
  const [size, setSize] = useState<number>()
  const ready = useRef(false)
  useEffect(() => {
    if (size === undefined) return
    if (reduced || !ready.current) {
      height.setValue(size)
      ready.current = true
      return
    }
    const animation = Animated.timing(height, {
      toValue: size, duration: 190, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [height, size, reduced])
  return (
    <Animated.View style={{ overflow: 'hidden', height: ready.current ? height : undefined }}>
      <View style={{ flexShrink: 0 }} onLayout={e => setSize(Math.ceil(e.nativeEvent.layout.height))}>
        {children}
      </View>
    </Animated.View>
  )
}

export type Task = { id: string; title: string; lane: number; color?: string }

function Selector({ theme, labels, selected, change }: {
  theme: Theme; labels: readonly string[]; selected: number; change: (index: number) => void
}) {
  const c = palette(theme)
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {labels.map((label, i) => (
        <Pressable key={i} role="button" aria-pressed={i === selected} onPress={() => change(i)}
          style={({ pressed }) => ({
            flex: 1, minHeight: 44, padding: 3, alignItems: 'center', justifyContent: 'center',
            backgroundColor: i === selected ? c.ink : c.soft, opacity: pressed ? 0.8 : 1, borderRadius: c.radius,
          })}>
          <Text style={{ textAlign: 'center', fontSize: 13, fontWeight: '600', color: i === selected ? c.surface : c.ink }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  )
}

export type KanbanProps = Theme & {
  lanes: readonly string[]
  tasks: readonly Task[]
  onMove: (id: string, lane: number) => void
  /** Show the full board in a container wide enough for all lanes. */
  columns?: boolean
  fit?: boolean
  renderTask?: (task:Task) => React.ReactNode
}

export function Kanban({ lanes, tasks, onMove, columns=false, fit=false, renderTask, ...theme }: KanbanProps) {
  const c = palette(theme)
  const [index, setIndex] = useState(0)
  const [editing, edit] = useState<string>()
  const lane = Math.max(0, Math.min(index, lanes.length - 1))
  const visible = tasks.filter(task => task.lane === lane)
  const reveal = useReveal(lane)
  if (!lanes.length) return null

  function cards(list:readonly Task[]) {
    if (!list.length) return <Text style={{ color:c.muted, fontSize:14, padding:12 }}>No tasks here</Text>
    return list.map(task => (
      <View key={task.id}>
        <Pressable role="button" aria-expanded={editing === task.id} accessibilityLabel={'Move ' + task.title}
          onPress={() => edit(editing === task.id ? undefined : task.id)}
          style={({ pressed }) => ({
            flexDirection: 'row', alignItems: 'center', padding: renderTask ? 0 : 11,
            backgroundColor: pressed ? c.line : c.soft, opacity:pressed?.82:1,
            gap: 9, borderRadius: c.radius, minHeight: 52, outlineOffset: -3,
          })}>
          {renderTask ? renderTask(task) : <>
            <View style={{ width: 4, height: 22, borderRadius: 2, backgroundColor: task.color || c.accent }} />
            <Text style={{ color: c.ink, fontWeight: '600', fontSize: 14, flex: 1 }}>{task.title}</Text>
            <View aria-hidden style={{ gap: 3, flexDirection: 'row' }}>
              {[1, 2, 3].map(i => <View key={i} style={{ width: 4, height: 4, backgroundColor: c.muted, borderRadius: 2 }} />)}
            </View>
          </>}
        </Pressable>
        {editing === task.id && <View style={{ gap: 6, marginVertical: 8 }}>
          <Text style={{ color: c.muted, fontSize: 13 }}>Move to</Text>
          <Selector theme={theme} labels={lanes} selected={task.lane} change={i => {
            if (i !== task.lane) onMove(task.id, i)
            edit(undefined)
            setIndex(i)
          }} />
        </View>}
      </View>
    ))
  }
  if (columns) return <View style={{width:'100%',flexDirection:'row',gap:12}}>
    {lanes.map((label,i)=>{
      const list=tasks.filter(t=>t.lane===i)
      return <View key={i} style={{flex:1,gap:12}}>
        <View style={{flexDirection:'row',gap:9,alignItems:'center',paddingHorizontal:2}}>
          <Text role="heading" aria-level={2} style={{fontWeight:'600',fontSize:16,color:c.ink}}>{label}</Text>
          <Text style={{fontSize:13,color:c.muted,fontWeight:'600',backgroundColor:c.soft,borderRadius:6,
            paddingHorizontal:7,paddingVertical:2}}>{list.length}</Text>
        </View>
        <AutoHeight>
          <View style={{gap:10}}>{cards(list)}</View>
        </AutoHeight>
      </View>
    })}
  </View>
  return <View style={[card(c), { padding: 10, gap: 9 }, fit&&{maxWidth:'100%'}]}>
    <Selector theme={theme} labels={lanes} selected={lane} change={i => { edit(undefined); setIndex(i) }} />
    <AutoHeight>
      <Animated.View style={[reveal, { gap: 6, paddingVertical: 3 }]}>{cards(visible)}</Animated.View>
    </AutoHeight>
    <Text aria-live="polite" style={{ color: c.muted, fontSize: 13, paddingLeft: 4 }}>
      {visible.length} of {tasks.length} tasks · {lanes[lane]}
    </Text>
  </View>
}

export function Example(theme: Theme = {}) {
  const [tasks, setTasks] = useState([
    { id: 'a', title: 'Review icons', lane: 0 },
    { id: 'b', title: 'Tune motion', lane: 0, color: '#936ef1' },
    { id: 'c', title: 'Dark theme', lane: 1, color: '#229777' },
    { id: 'd', title: 'Type scale', lane: 2 },
  ])
  return <Kanban {...theme} lanes={['To do', 'Doing', 'Done']} tasks={tasks}
    onMove={(id, lane) => setTasks(rows => rows.map(t => t.id === id ? { ...t, lane } : t))} />
}
