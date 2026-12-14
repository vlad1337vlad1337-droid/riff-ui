[![Riff UI](../assets/riff.svg)](https://riffui.com/)

# Add a component

Riff UI components are standalone TypeScript files. Choose a file from the [local index](../CATALOG.md) or try its controls in the [interactive catalog](https://riffui.com/components/). Every file in [native](../native) exports a named component and an `Example` with demo state.

## Run the example first

Save [Button.tsx](../native/Button.tsx) next to a screen in an existing React Native or Expo app. Preserve the MIT notice at the top. The following screen lets you try the button before connecting your own data.

```tsx
import { Example as ButtonDemo } from './Button'

export default function PreviewScreen() {
  return <ButtonDemo />
}
```

Tap the button twice. The example changes its label and selection state, then returns to its initial state. For a different starting point, [open the editor](https://riffui.com/components/button/?edit=1), change the labels, accent or radius, and download the resulting TSX.

## Connect a real action

Use the named export when your screen owns the data. In this example, the caller provides the initial follow state and an asynchronous save function. The button stays busy until that promise settles. A failed request keeps the old value and shows a retry message.

```tsx
import { useState } from 'react'
import { Alert, useColorScheme } from 'react-native'
import { Button } from './Button'

type Props = {
  initiallyFollowing: boolean
  save: (next: boolean) => Promise<void>
}

export function FollowButton({ initiallyFollowing, save }: Props) {
  const [following, setFollowing] = useState(initiallyFollowing)
  const [busy, setBusy] = useState(false)
  const dark = useColorScheme() === 'dark'

  async function toggle() {
    if (busy) return
    const next = !following
    setBusy(true)
    try {
      await save(next)
      setFollowing(next)
    } catch {
      Alert.alert('Could not update your follow status', 'Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button
      dark={dark}
      accent="#ff5425"
      radius={14}
      label={following ? 'Following' : 'Follow'}
      variant={following ? 'outline' : 'solid'}
      selected={following}
      loading={busy}
      onPress={toggle}
    />
  )
}
```

If your app already stores follow state in a shared cache, read the current value from that cache and use your existing mutation handler. Let the server decide whether a change is allowed.

## Wire a controlled chart

[ActivityChart.tsx](../native/ActivityChart.tsx) accepts an array of readings, a selected index and a callback. Tapping a bar reports an index. The parent can use it for the chart and its caption.

```tsx
import { useState } from 'react'
import { Text, useColorScheme, View } from 'react-native'
import { ActivityChart } from './ActivityChart'

const readings = [
  { label: 'Monday', value: 4820 },
  { label: 'Tuesday', value: 6270 },
  { label: 'Wednesday', value: 8390 },
  { label: 'Thursday', value: 7430 },
  { label: 'Friday', value: 5620 },
] as const

export default function ActivityScreen() {
  const [day, selectDay] = useState(2)
  const dark = useColorScheme() === 'dark'
  return (
    <View style={{ gap: 12 }}>
      <ActivityChart
        dark={dark}
        data={readings}
        unit="steps"
        selected={day}
        onSelect={selectDay}
      />
      <Text style={{ color: dark ? '#fafafa' : '#171717' }}>
        {readings[day]?.label}
      </Text>
    </View>
  )
}
```

When a new dataset has fewer entries, reset the selected index before rendering. The [live example](https://riffui.com/components/activity-chart/) also connects a period switch.

## Customize and verify

- **Appearance.** Try a palette in the [theme builder](https://riffui.com/themes/). Keep the accent in six-digit hex and pass the current color scheme through `dark`. Check the component’s props before sharing theme values across screens.
- **Motion.** Try the interaction with reduced motion enabled. Make sure a change is still clear through a label or selection state.
- **Accessibility.** Test large text, narrow screens and assistive technology. Confirm the label and current state make sense together. Test keyboard interaction on the web.
- **Services.** Connect sign-in, chat, purchase and audio handlers in your app. For example, [TelegramLoginButton](../native/TelegramLoginButton.tsx) exposes `onPress` and `loading`. Your app handles the [Telegram Login flow](https://core.telegram.org/bots/telegram-login).
- **Assets.** Check [provider guidance](../NOTICES.md) before adding your own store badges. [GlassDock](../native/GlassDock.tsx) uses `scene` for its sample background. Its source includes a separate optional iOS glass adapter. Rendering varies across platforms.

[Explore screen examples](screens.md) · [Connect an assistant](mcp.md) · [Browse all components](../CATALOG.md)
