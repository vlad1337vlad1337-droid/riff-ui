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
// https://riffui.com/components/telegram-bot-start/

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

export type TelegramBotStartProps = Theme & {
  title: string
  description: string
  label: string
  onStart: (link: string) => void
  username: string
  payload?: string
  active?: boolean
}

export function TelegramBotStart({
  title, description, label, onStart, username, payload, active = false, ...theme
}: TelegramBotStartProps) {
  const c = colors(theme)
  const reduced = useReducedMotion()
  const progress = useSpring(active ? 1 : 0, reduced)
  const bot = username.replace(/^@/, '')
  const valid = /^[A-Za-z0-9_]{5,32}$/.test(bot) && (!payload || /^[A-Za-z0-9_-]{1,64}$/.test(payload))
  const link = 'https://t.me/' + bot + (payload ? '?start=' + payload : '')
  return (
    <View style={{ width: '100%', maxWidth: 284, alignSelf: 'center', padding: 14, gap: 12, borderWidth: 1,
      backgroundColor: c.base, borderColor: c.line, borderRadius: c.radius + 6 }}>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <View aria-hidden style={{ width: 66, height: 66 }}>
          <View style={{ width: 66, height: 66, borderRadius: 33, backgroundColor: '#111116', alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, transform: [
              { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['-9deg', '8deg'] }) },
            ] }}>
              {[0, 1].map(i => <Animated.View key={i} style={{
                width: 15, height: 20, borderRadius: 9, backgroundColor: '#fafaff', justifyContent: 'center', alignItems: 'center',
                transform: [{ scaleY: i ? progress.interpolate({ inputRange: [0, .45, 1], outputRange: [1, .2, 1] }) : 1 }],
              }}>
                <Animated.View style={{ width: 8, height: 10, borderRadius: 5, backgroundColor: '#111116',
                  transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-1, 2] }) }] }} />
              </Animated.View>)}
            </Animated.View>
            <View style={{ width: 16, height: 4, borderRadius: 3, backgroundColor: c.accent, marginTop: 6 }} />
          </View>
          <View style={{ position: 'absolute', right: -3, bottom: -1, padding: 2, borderRadius: 15, backgroundColor: c.base }}>
            <TelegramMark size={22} />
          </View>
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: c.ink, fontWeight: '700', fontSize: 17, letterSpacing: -.3 }}>{title}</Text>
        <Text numberOfLines={2} adjustsFontSizeToFit style={{ maxWidth: 220, color: c.muted, fontSize: 13, lineHeight: 17, textAlign: 'center' }}>
          {valid ? description : 'Check the bot username and start parameter.'}
        </Text>
      </View>
      <Action reduced={reduced} label={label + ' @' + bot} disabled={!valid} onPress={() => onStart(link)}
        style={{ borderRadius: c.radius, backgroundColor: c.ink, paddingHorizontal: 10 }}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, color: c.base, fontSize: 14, fontWeight: '600' }}>{label}</Text>
        <View aria-hidden style={{ width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderColor: c.base, transform: [{ rotate: '45deg' }] }} />
      </Action>
    </View>
  )
}

// Supply your own bot username. Only the host app can choose to open the link.
export function Example(theme: Theme = {}) {
  const [active, setActive] = useState(false)
  return <TelegramBotStart {...theme} title="Riff Bot" username="example_bot" payload="presets"
    description={active ? 'Welcome! Which preset should we try?' : 'Find a motion preset in Telegram.'}
    label={active ? 'Back' : 'Start bot'} active={active} onStart={() => setActive(!active)} />
}

// Telegram logo from https://telegram.org/tour/screenshots . This independent UI is not endorsed by Telegram.
const telegramLogo = { uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAAQAElEQVR4AeycS4xc1ZnH/1/ZBqSExOFhmCBFJoNt3CYwjGSzyCK8ZpFsgGgWwWBsHInIPDUbttFsWcwI2wHBBtnE4LQRhs1Ek5CBDQt7pDA8zIDitnsU8fC7GZSZBOg6+f3Pvbe6qlxtd3c9utvuU9853/c/595zzvc4371VDa5pjpa/e+7U0muHT/1g9fDJLav3nPiX1cMnXh7ac2If/PDQnpOnhoZPfAFP4DQ0fBL5xCnkw/Tv47qXi3tObrl2+NgPPNccVVNzxgHXDH9y+ZqXTt6NAZ/BsO998fV0qhbpjQg9FYp/ioi7pFgXEcslLVXEElHAUgg5liIvV8Q6Ou6KfI+eqsWiNzwXTnlv6KWTz3gNr6U5UmbVAatePPbtoZdOPTo0fPI/luiCoymlF5L0gJTWKCEpwTpzBjDhdMblOR+o19MLF8QFR72m1/YemGjWaFYcMLTn+B1De068vGjxoo+U6k8qdEuEbRCquKIVV/0V73483aKUnly0uPaR9zLEnrzioOtAHZDz+fDx91KKV1LSXUQ8NiDeARCyI3o2sPcSr/AMeW/18PEtg3TCQBxQGP7E4YjkfL7GUewAn4N8TSie4jl02HsehCP66oCh3cfvIKJ+L9WfktLyHOVlXk+Z05t5RpyAOYLZq9gzLwO/tw79dERfHOAH29Cvjv9StXglFDdSSdluVXLLrnMbExE3WgfrYp3Uh9JzB6zec/y+2qI4wLvLPTmuCft5z0P3WCfr1msf9NQB5M5nyCg72CTv6SLapaKRzEOU3BQ8i7mZB5jvHpG0Y2j42DPstmfUEwdg+KHVvzq+j0h/gGMrnEAFeZucgDmHOZ7ep5n5dPaHOg+sHj6+zzpbvW5r1w7gQfVDrP0mEc43ULYThDQkc2Dm5xqW0DW9WehuJWdeu3KAc2K9Pv5vvM8vLSKJmCJEmmXG8M/p/dU183WcfS9N6G4bzNz80owdwDHcghF3RPPqLYABMIRQUgugDwwhlNQC6ANDCCW1APrAEEJJLYA+MIRQUgugDwwhlNQC6ANDCCW1APqM62lHtgVwJjQjB+QFU3rKubPM9MXaDnR3FojIN9F5rmNskW1S6TkNPm0H5CPHgtUaoajEzON8xdgk2yZbYerNtBwwtOfoD9N4fYejnhxIrCOR82nJRrk9v3m9vmNo91FeSvrggKHhT4ZSPV7wy00w/wJXPuvtdkihF2wrTbFM+QSkVHuOqF9KwBPl5HZS+4Lc0Q7YqPbcFO0/tbega3cf4dtf8NcoTXidY2Dvi2LeqG0YqMaY76GjGQPPuXHxl7vCZjprOesJWL37yH3M8gDRT+Q35XnC333EQNFf4nxFJcPP13HbrLQd4uR0RgcUvwDGkxKhK9EW3JIoQQ8MCqpABbckStADg0KSQAW3JErQA4OCKlDBLYkS9MCgoApUcEuiBD0wKKgCFdySKEEPDAqqQAW3JErQA4OCKlDBLYkS9MCgoApUcEuiBD0wKKgCFdySXCKeLGxo0Lme0QER408Q0Usdxb4d2YzKAyC3BV8YL+xwmn1SWhpp/AlMNSlN6oBVuz+9IxT3NN8ZzQB5AWOEJupoj1rcY1s2XdYiTuqASPFz53hXOZdTLbsu4MShJ95Lm5zNHqH4eYvVm0BHB/Dw2KJINyq4NbgarpJblJsFLNvBpjDXmewh3bhq95Et6lA6OoAofxznyp5d4FgNI0Bd2UOp/jgznUanOSB7KrTcDrVXF7jUGzvE8pxZ1FpOc0DU6w/Z22Q4LXCCXljCKb8nvP5Qq/nV+k141e6P7lDEmuCqkD/KbUjnLL9p2YXaeeu39MFPrqReQb1Sj1z39b7oixXXrNqFjTVRWk5ApEUb8bfO9bp22RLtwOj//ZMrMl+37IIJiyA9dN3X5Gv6YYeoLdrIEg1qOKD8xnZXEe0iAlyj5JZd5y++CSPvvPWSHOHm7UZXWwlwoH1kLiTXKLll17PjkJruMUp3lbaWS8MB0vg/8vZD3sfvznk8AM4FvPZyR/slRPolOpvRbZCqTujee3vY1tU6Ew5I6c78Tmt/2VEAiOsAkOhvwQBIot9k3oIBkOTBAd+/7ooLtPO2S/XB3VdmPh3DqypsHgKxeUjo0YIBkES/ybwFAyDJg+33Y2uVJTug+B8W0i32ungCcAxg9nziMiqngQ66kefwuKN9522XaCopBsXOSPuP/KVVX/TumX2UbilsLmUHLP4qbs+7KVwmzTP+8Pcu1k4i3nVG0a5JSh/tUNk8O6Ce6jfnLRDpjnFcn6E554Dgz72ZZ4nr8gXw2Rq3oR3pH9z9N3qY10bjvKceNPuPflHM0kf9KptnB9RC3y9WlEKtJdp6onWY0daeVqSej+e3mX5EuyZKwwF0BRrAGhQNqRBipuOlzWvLnzu8lCheU+W3ijv6vUSF2/kgxx3djnJHe8/TjJU8rXLOiX53t+td4W71j5TW2Pa1iy5cfIPwYkRImYuCnLFUsICHpFCFS6Fk7g9JoV6O2/DP335Zzu/O85pBaY7mqd8eKhUpWcBDUqiX+l104UU31FKKIXt1ojrVcyZSVQeP1/pLU5dpxobf8LsT2vDacW1/93NNp+wr34AKm/RT//GhWlJthb0a7HC2+SPXXyxH/PMY39HPlmZE29/7XPdh+P88+hfddMWFmu7p8X0DsQe2r/GHl+UEu99yc1oj7gfK1+YvTZfpg/Xf1sPXXTytb6vt3tnP28uG3x3Xtnc+z/qs9Q9tOLP9urPhQdmjHml5DWtflb2tkE+ABJdy20980xUXldF+WVdGV1mcZu7D+PuPfMHeReQz/wyMbycGcwaz9FP/PH9KV9VYa1mOesdMdn0D4ZvibaDR04Nxp5adt1+aH6yWWb8r8jfWHPXv/m9jv8WpunRG83q+XurLpmzZorbbT1rmE7C02mlYyI0FEQNS0SiXPJSbDIuhKeB15GHn9g/XX5Wjfh2poZihu9ZRb+PbaJ7JW1l35YV6/rbLDLuunq9Qspiq15hZl/oEfA3Bj3q8hGQvwQrPIXSB19rwGMMG6ZXR2ZH283Dd8NoxbSPqvU/3mVfrZTzjhlPve9E7S3BDz99rzJxfqymKf3UEntdp5oXHc6vmfrmQIPMI3LB5PEf8P1yeI9FyHu9Rk6OeN5wqV1frrrvSOb/7yN/HgzxvFb0m069n49ie7wH4FS/7nRePQAVGgMiGjCFARX91HR1Q6/g63t8d7a7repRmsrI0TjOO+q3vfJZPK4tDxfqP8GOc1+Syrmnfp38+bX4Wgs6uPxdBxXUIULE/BKjob7cfPwOlL4WrITVzudAJqbm/wnIBQPL4o9d/g/x+uXod8aJsJ9XY+E491Xp0q1r34e99Q70q7fNXuJ3n9eiE5H20c7nQCWnScelLToD+5OSPf/B8ptxMF/c64kWpon7bO7zhgNv3+QiG76Xxvd509e7mes7Hn2qkujHrlj2FMFOeH4jc3ytqRD0/C3jO9n35xPXS+F6jccIA7ev1AzPnGD9F6CieyDmqG+7cuXLXH+Vo7cYZjsINrx3V1rc/I+DZEc8g2pb9PUy667XxsTnrcfg7rNe+fq8wax6theKjQOIkkKpCnbkm6a+u9zhVwQ9fn2k7KWMVznAUu2qKZQOvlhswfv42G2K2ULEf5KAq9OgN35RTj/pQ7PxivVArVxvuzTizflQjtEZxOgzvEwOFjI9JbrRFv2XXaY5v5Y3Fkbzyl3/Uht8elU+GlVRTMd6Gw3zNviN/Ltdj5Zb12Bu4X5Ffbeds67OrM+5vuuNMNlqrS3/I3g4JUkMGQD3Dzq/bcYgj3Kejqsbb3/2sWEcqOAvnfUgN3M/IV1lYtrFe+/p9wn/gBIy/73fTuVyd711LO/WF+SQO2gbjafz92lfjeluy70Vp5TFJv8r+QY0/cv031e/i9KNSr4r3Wz/bvjZ6/9Vj5KIDyoVE28Sd0zIk93figxj3z9bF2oNoB6h/0gHbvpbVCr2Z+RxsHJlOD/3e2iDWaNGhtHnhANXf4BTkcedB3jmgIhrmAr73t59qGw/wvME+Nfs+/f8888D0tc1ZMTsgffnVa/Jjno6CheYatgNc1YeSo79QvFS7//pnm6NLdsDBzSuO4fnXfQr8PaDgnAAAlE8D4yXnLjpnA297e0wrnv+fnp8Gp7lB6sNar9vmWLL4b0MthOIVhZQDoZmL0oyRRW1cx3ALZqwF92F82ztjPXdCQ59p7t+Xt+jrDmpjvg76h23tfmo+AXDVlsRLBDbBz7tNDv6S8wbUsZ9OyKPc48NRXk8nRF+JfUXzfAxCXY9vffuU7v3NETl6vf9uqn/HIirZUwc9+rB/27rab8MBH979nY/x2l68Y4dSLWlO8/38dLEBJ2zr8gHteaxtSP3XN2Kvba2yNBxgnOqp+New7PV5VIvT8OmMTwNndXDaYmPbuqotDji48epXGTgQOQ5UtgUPaU5jR3FxGvKfNzTVso3nSZSamfs+80AI+mG0hVS06gYfKG2sqrQ4IHfW9YtGPiQunBjnE976X342TOM0ND+f+q1vpF9kGzc1pzng4Karnw5pFDebJB4MosPVTPMA+8F872/85e3sp2ErJ0BWjAr1Td9QGj244eqn1VZOc4DHeUt5oop886r6JFSy+VzHPg3+7mCdOtU8hrLWxbWf+qQUT3TaQ0cH+BQo4i1qcY+j3tI85H5Ar3h+VNnY1qGsPiU5+o37r9db2aZeq612dEC+Jn31zzkqDJLfExDmMX+S7w0rdh7WNVTze/79E7/0O+sPgGNLzNeJJnXAwY0rXsUBu3Je5M4FjhGgadshpV3ZltzbiSZ1gC9eNL7kcfIiTzKfAF4X6AS7JXJmEefV5/76WG3MNsRgk9IZHfDhT7/zsRbFY1LkjygR4bYJAzNyvxRhHvJHlAwzCpAUYR7yR5QMMwqQFGEe8keUDDMKkBRhHvJHlAwzCpAUYR7yR5QMMwqQFGEe8keUDDMKkBRhHvJHlAwzCpAUYR7yR5QMMwqQFGEe8ke1eCzbUJOXMzrAt41s+O7OlOrPJuf/jtUpFF93HHP/+Tpef9a2sw3PVM/qAN88suman+HY/VQ8K2UeJZcWcGULc8n22G+baQplSg7I84zX7yfIx4hpns1VVMOdj0nHxQlZwNhnTNgq22wKzZQdwB8Q3lcsWh/iE3KrgGcJHuITGcn9IT4hSqgZg1qwRE/kVp2uyyPzaFyxeH22laZWpuwATzeycfmv8fDGHO058gn9ktPPychtC89ngqOTRzrwc2s8NtpGttVU67Qc4EnJbTtD8aDlhTphAdtkZNN3d070TE2atgM87cFNf/s0EV04gah2HwchM8K/5AU7H3AiIG2TUuNpsRk5wCsc2rSCX/ZqG3Pidke4oTqRw3T+4I2HCEirPJM6Ywd4sREfudCPeCb4v64jnXMufCKaKmO5P58E+s8VjB5jBNmPRjZdM+20Y9tVdRoOqG5p5SMbm99fVAAAAiVJREFUr/l1Len7BP5+0eTAzw3XnaMYtfZbZ+uOll1R1w7w6n7tOrhpxU2q843ZHYmgz5wTkfm5gznJz1pX62zVuq09cUC1iZHNK/nGHBvBY/kQ0EBAKXMaSC6Z00CG82GclMNrJjrmDfeo6akDvCfnxMX18TXE/i7yJAGDxCtSQ/ZzwNjVsmuzXOHmvmZ5dsZ3WSfrZh17WXvuAG/uw59e+/Gh+1feW0v1O6MWbwXxTd50qwbnQvcrBIUa/VFiScGnIKQocOM6iaHcmXmjP3cFfT0Y56+CNdXvtC7WSX0ofXFAtc+Dm699dWTTir8naB/kBIzms5CfD0glJ7ihCcy1LRgADXg81UdTige9d+tQ6dMP3lcHVBs+tHnF04c2r7paKEWkHggG4DlK3cwhfEB8qfJevWcNoAzEAZUeVmrk/pXXjZOaOBF7qbweObonKg8NaNBYe70n7817rPY7CD5QB1QKjZKaiLIfL0npqlA8FtLrHotAKgTaUETAoZJHNOPoajxYk+fTY97Doc0rf+w9sdLAaVYcUGnpBxuvrltHNq+6tabaspS0nkfDsxwBUkFxCvK1DJjnE1MItNMeP1BP6Vkp1tdSLPOaI5tWbvUeNItlVh3QrPfBzSuOEYkvHt686meHNq+6rh7/9626ajeTo/yj379y7V6F9sNHpfD3jC9VlpAsjwFHfU0o9iJzT+3Buuo3ey7PWcy98kWvxfiUqN8X/RUAAP//s7HJPAAAAAZJREFUAwCOJ3hAF9xIbQAAAABJRU5ErkJggg==' }
