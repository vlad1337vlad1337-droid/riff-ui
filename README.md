[![Riff UI](assets/riff.svg)](https://riffui.com/)

# Riff UI for React Native

**1,008 components · 28 categories · 7 screens · MIT**

Pick a component, copy its TypeScript file into your React Native or Expo app, and make it your own. Every component includes a working example and imports only React and React Native.

[Browse components](https://riffui.com/components/) · [Installation](https://riffui.com/docs/) · [Free screens](https://riffui.com/templates/) · [Theme builder](https://riffui.com/themes/) · [AI and MCP](https://riffui.com/connect/)

## Quick start

Save [Button.tsx](native/Button.tsx) next to your screen. The file includes its license and handles press feedback, loading and the system’s reduced motion preference.

```tsx
import { useState } from 'react'
import { useColorScheme } from 'react-native'
import { Button } from './Button'

export default function ProfileScreen() {
  const [following, setFollowing] = useState(false)
  const dark = useColorScheme() === 'dark'

  return (
    <Button
      dark={dark}
      accent="#ff5425"
      radius={14}
      label={following ? 'Following' : 'Follow'}
      variant={following ? 'outline' : 'solid'}
      selected={following}
      onPress={() => setFollowing(current => !current)}
    />
  )
}
```

Tap the button to toggle its state. To save that choice, connect `onPress` to your data layer. Pass `loading` while a request is pending to prevent repeated taps.

For a quick preview, import `{ Example as ButtonDemo }` from the same file and render `<ButtonDemo />`. To start with different values, [edit Button on the website](https://riffui.com/components/button/?edit=1) and download the resulting TSX.

## Find a component

Open the [full index](CATALOG.md) for all 28 categories. Use the [interactive catalog](https://riffui.com/components/) to try gestures and compare themes.

| Use case | Component | Try it |
| --- | --- | --- |
| Start a sign-in flow | [TelegramLoginButton](native/TelegramLoginButton.tsx) | [Preview](https://riffui.com/components/telegram-login-button/) |
| Choose a focus interval | [FocusDial](native/FocusDial.tsx) | [Preview](https://riffui.com/components/focus-dial/) |
| Explore activity over time | [ActivityChart](native/ActivityChart.tsx) | [Preview](https://riffui.com/components/activity-chart/) |
| Switch between destinations | [GlassDock](native/GlassDock.tsx) | [Preview](https://riffui.com/components/glass-dock/) |
| Review a proposed action | [ApprovalCard](native/ApprovalCard.tsx) | [Preview](https://riffui.com/components/approval-card/) |

The samples use local state. Supply your own services for sign-in, payments, messaging and media playback. The repository uses built-in artwork or text in place of demo photos and selected provider badges. [Asset notes](NOTICES.md) explain how to supply approved artwork.

## Screens

Copy a screen from [examples](examples) and the files it imports from [native](native). Keep the two folders side by side or adjust the relative imports. Each screen has a default export.

| Screen | Files to copy alongside it | Live example |
| --- | --- | --- |
| [Dashboard](examples/StudioDashboard.tsx) | KPIGroup, SegmentedControl, AreaChart | [Overview](https://riffui.com/templates/?screen=StudioDashboard) |
| [Finance](examples/LedgerScreen.tsx) | SegmentedControl, BarChart, Checkbox | [Cash flow](https://riffui.com/templates/?screen=LedgerScreen) |
| [CRM](examples/PipelineScreen.tsx) | Kanban, Button | [Sales pipeline](https://riffui.com/templates/?screen=PipelineScreen) |
| [Mail](examples/StudioMail.tsx) | ChatListView, Button | [Inbox](https://riffui.com/templates/?screen=StudioMail) |
| [Support](examples/SupportChat.tsx) | ChatConversation, Button | [Chat](https://riffui.com/templates/?screen=SupportChat) |
| [Approvals](examples/AgentReview.tsx) | ApprovalCard, ChatMessage, Button | [Review changes](https://riffui.com/templates/?screen=AgentReview) |
| [Commerce](examples/DropShop.tsx) | ItemCardGroup, SegmentedControl, Button | [Storefront](https://riffui.com/templates/?screen=DropShop) |

## Use with a coding assistant

Give your assistant a link to a single component’s [Markdown reference](https://riffui.com/code/Button.md) or point it at [the local file](native/Button.tsx). For example, try this prompt.

> Add the local Riff UI Button to my profile screen. Use the existing follow handler, keep the pending state visible and match the system color scheme. Preserve the license and accessibility labels.

For a larger project, [connect a local MCP client](https://riffui.com/connect/). Download the [MCP kit](https://riffui.com/riff-ai.zip), unpack it and keep its files together. Point your client at `riff-mcp.mjs` inside the extracted folder. The kit runs with Node.js 22.12 or newer and includes its own registry and examples.

[LLM index](https://riffui.com/llms.txt) · [Component registry](https://riffui.com/registry.json) · [Plain HTML catalog](https://riffui.com/components/all/)

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md) to run the [source checks](scripts/check.mjs) and [refresh the index](scripts/catalog.mjs). The development dependencies are only needed to check the library itself. For sensitive reports, follow [SECURITY.md](SECURITY.md).

## License

Use the components and screens in personal or commercial projects under the [MIT License](LICENSE). Keep the copyright and permission notice with copies or substantial portions of the code. [Third-party marks and credits](NOTICES.md) have separate terms.
