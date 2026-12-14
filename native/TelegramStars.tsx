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

// Category: Telegram
// https://riffui.com/components/telegram-stars/

import { useState, useEffect, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Image, Platform, Pressable, Text, View, type ViewStyle } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function colors({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent,
    radius,
    dark,
    ink: dark ? '#fbfbfc' : '#17171b',
    base: dark ? '#202025' : '#ffffff',
    line: dark ? '#403f45' : '#e5e5ea',
    muted: dark ? '#bcbcc8' : '#5d5d69',
    soft: dark ? '#313139' : '#f3f3f6',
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
    let mounted = true
    const handle = (next: boolean) => { if (mounted) setReduced(next) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', handle)
    AccessibilityInfo.isReduceMotionEnabled().then(handle, () => handle(true))
    return () => { mounted = false; sub.remove() }
  }, [])
  return reduced
}

function useSpring(target: number, reduced: boolean) {
  const [value] = useState(() => new Animated.Value(target))
  useEffect(() => {
    if (reduced) value.setValue(target)
    else Animated.spring(value, {
      toValue: target, stiffness: 286, damping: 23, mass: 0.84,
      useNativeDriver: Platform.OS !== 'web',
    }).start()
    return () => value.stopAnimation()
  }, [value, target, reduced])
  return value
}

type ActionProps = {
  label: string
  reduced: boolean
  onPress: () => void
  children: ReactNode
  style: ViewStyle
  grow?: boolean
  selected?: boolean
  disabled?: boolean
}

function Action({ label, reduced, onPress, children, style, grow, selected, disabled }: ActionProps) {
  const [pressed, press] = useState(false)
  const scale = useSpring(pressed ? .96 : 1, reduced)
  return (
    <Pressable role="button" disabled={disabled} accessibilityLabel={label} aria-pressed={selected}
      onPress={onPress} onPressIn={() => press(true)} onPressOut={() => press(false)}
      style={{ minWidth: 44, minHeight: 44, flex: grow ? 1 : undefined, opacity: disabled ? .6 : pressed ? .85 : 1 }}>
      <Animated.View pointerEvents="none" style={[{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        minHeight: 44, gap: 7, transform: [{ scale }],
      }, style]}>
        {children}
      </Animated.View>
    </Pressable>
  )
}

function TelegramMark({ size = 24 }: { size?: number }) {
  return <Image accessible={false} aria-hidden source={telegramLogo} defaultSource={telegramLogo}
    resizeMode="contain" style={{ width: size, height: size }} />
}

export type TelegramStarsProps = Theme & {
  title: string
  amounts: readonly number[]
  onConfirm: (stars: number) => void
  label?: string
  confirmLabel?: string
  cancelLabel?: string
}

export function TelegramStars({
  title, amounts, onConfirm, label = 'Review', confirmLabel = 'Confirm', cancelLabel = 'Back', ...theme
}: TelegramStarsProps) {
  const c = colors(theme)
  const reduced = useReducedMotion()
  const values = [...new Set(amounts.filter(v => Number.isSafeInteger(v) && v > 0))]
  const [choice, setChoice] = useState(values[0])
  const [review, setReview] = useState<number>()
  const amount = values.includes(choice) ? choice : values[0]
  const confirming = review !== undefined && review === amount
  const progress = useSpring(confirming ? 1 : 0, reduced)
  useEffect(() => { if (!confirming) setReview(undefined) }, [confirming])
  if (amount === undefined) return null
  return (
    <View style={{ width: '100%', maxWidth: 292, alignSelf: 'center', gap: 12, padding: 13, backgroundColor: c.base,
      borderRadius: c.radius + 6, borderWidth: 1, borderColor: c.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TelegramMark size={22} />
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 15, fontWeight: '600', color: c.ink, flexShrink: 1 }}>{title}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        {values.map((value, i) => {
          const selected = value === amount
          return (
            <Action key={value} grow label={value + ' Stars'} selected={selected} reduced={reduced}
              onPress={() => { setChoice(value); setReview(undefined) }}
              style={{ flexDirection: 'column', borderRadius: c.radius, borderWidth: 1, gap: 5, paddingVertical: 9,
                borderColor: selected ? c.accent : c.line, backgroundColor: selected ? c.accent + '19' : c.base }}>
              <Animated.View aria-hidden style={{ width: 42, height: 30, alignItems: 'center', justifyContent: 'center',
                transform: [{ scale: selected ? progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) : 1 }] }}>
                {i > 0 && <Image accessible={false} source={star} defaultSource={star}
                  style={{ position: 'absolute', left: 0, top: 8, width: 19, height: 19, transform: [{ rotate: '-22deg' }] }} />}
                {i > 1 && <Image accessible={false} source={star} defaultSource={star}
                  style={{ position: 'absolute', right: 0, top: 8, width: 19, height: 19, transform: [{ rotate: '22deg' }] }} />}
                <Image accessible={false} source={star} defaultSource={star} style={{ width: 27, height: 27 }} />
              </Animated.View>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: c.ink, fontWeight: '600', fontSize: 14 }}>{value}</Text>
            </Action>
          )
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {confirming && <Action label={cancelLabel} reduced={reduced} onPress={() => setReview(undefined)}
          style={{ backgroundColor: c.soft, borderRadius: c.radius, paddingHorizontal: 10, maxWidth: 74 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: c.ink, fontSize: 13, flexShrink: 1 }}>{cancelLabel}</Text>
        </Action>}
        <Action grow label={(confirming ? confirmLabel : label) + ' ' + amount + ' Stars'} reduced={reduced}
          onPress={() => {
            if (!confirming) { setReview(amount); return }
            setReview(undefined)
            onConfirm(amount)
          }} style={{ backgroundColor: c.ink, borderRadius: c.radius, paddingHorizontal: 6 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: c.base, fontSize: 14, fontWeight: '600', flexShrink: 1 }}>
            {confirming ? confirmLabel : label} {amount} Stars
          </Text>
        </Action>
      </View>
    </View>
  )
}

// onConfirm reports intent only. An invoice and a verified payment belong to your bot.
export function Example(theme: Theme = {}) {
  const [amount, setAmount] = useState<number>()
  useEffect(() => {
    if (amount === undefined) return
    const timer = setTimeout(() => setAmount(undefined), 1800)
    return () => clearTimeout(timer)
  }, [amount])
  return <TelegramStars {...theme} title={amount ? amount + ' Stars · Demo' : 'Telegram Stars'}
    amounts={[50, 150, 500]} onConfirm={setAmount} />
}

// Telegram logo from https://telegram.org/tour/screenshots . This independent UI is not endorsed by Telegram.
const telegramLogo = { uri: 'data:image/png;base64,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' }
// Riff UI star artwork.
const star = { uri: 'data:image/png;base64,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' }
