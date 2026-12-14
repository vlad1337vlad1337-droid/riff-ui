<a href="https://riffui.com/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.png">
    <img width="100%" src="assets/hero-light.png" alt="Riff UI — Free UI components for React Native, including Activity Chart, Mood Bloom and Glass Dock">
  </picture>
</a>

<p align="center">
  <a href="https://riffui.com/components/"><strong>Browse&nbsp;components</strong></a> &ensp;
  <a href="https://riffui.com/docs/">Docs</a> &ensp;
  <a href="https://riffui.com/themes/">Themes</a> &ensp;
  <a href="#screens">Screens</a> &ensp;
  <a href="docs/mcp.md">AI&nbsp;&amp;&nbsp;MCP</a>
</p>

<!-- catalog:start -->
**Riff UI** gives you [1,008 TypeScript components](CATALOG.md) across 28 categories and [7 complete screens](docs/screens.md) for React Native and Expo.
<!-- catalog:end -->

Copy the files you need into your app. Each component imports only React and React Native, and each includes a working example.

## Quick start

Save [Button.tsx](native/Button.tsx) beside your screen in an existing app. Import the component by name and give it a label and a press handler.

```tsx
import { useState } from 'react'
import { Button } from './Button'

export default function ProfileScreen() {
  const [following, setFollowing] = useState(false)

  return (
    <Button
      label={following ? 'Following' : 'Follow'}
      selected={following}
      variant={following ? 'outline' : 'solid'}
      onPress={() => setFollowing(current => !current)}
    />
  )
}
```

Tap **Follow** to change the label and appearance. [Edit the button online](https://riffui.com/components/button/?edit=1) to try a different accent or radius. The [component guide](docs/components.md) shows how to follow the system theme, save changes and handle errors.

## Explore the library

Browse the [component index](CATALOG.md) by category. Try a few examples in the browser or open their source here.

| Interactive demo | Source |
| --- | --- |
| [Inspect a week of activity](https://riffui.com/components/activity-chart/) | [ActivityChart](native/ActivityChart.tsx) |
| [Choose a mood](https://riffui.com/components/mood-bloom/) | [MoodBloom](native/MoodBloom.tsx) |
| [Switch tabs in a glass dock](https://riffui.com/components/glass-dock/) | [GlassDock](native/GlassDock.tsx) |
| [Set a focus timer](https://riffui.com/components/focus-dial/) | [FocusDial](native/FocusDial.tsx) |
| [Try a Telegram login button](https://riffui.com/components/telegram-login-button/) | [TelegramLoginButton](native/TelegramLoginButton.tsx) |

## Screens

<a href="https://riffui.com/templates/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screens-dark.png">
    <img width="100%" src="assets/screens-light.png" alt="Riff UI analytics dashboard, Orbit storefront and monthly spending screens">
  </picture>
</a>

Start with a [dashboard](examples/StudioDashboard.tsx), [storefront](examples/DropShop.tsx) or [finance screen](examples/LedgerScreen.tsx). The [screen guide](docs/screens.md) lists the exact files for each example, including the inbox, support chat, sales pipeline and action review.

The demos use local state. Connect your own services for sign-in, purchases, messaging and playback. See the [asset notes](NOTICES.md) for media and provider marks.

## AI and MCP

Connect your editor to **`https://riffui.com/mcp`** over Streamable HTTP. Five read-only tools let an assistant search the catalog, inspect props and retrieve complete TSX files. No download, Riff UI account or API key is required.

<p align="center">
  <a href="https://riffui.com/connect/?client=codex"><strong>Codex</strong></a> &ensp;·&ensp;
  <a href="https://riffui.com/connect/?client=claude"><strong>Claude&nbsp;Code</strong></a> &ensp;·&ensp;
  <a href="https://riffui.com/connect/?client=cursor"><strong>Cursor</strong></a> &ensp;·&ensp;
  <a href="https://riffui.com/connect/?client=vscode"><strong>VS&nbsp;Code</strong></a> &ensp;·&ensp;
  <a href="https://riffui.com/connect/?client=antigravity"><strong>Antigravity</strong></a>
</p>

Choose your editor above, confirm the connection in your client and try this request.

> Find Riff UI’s ActivityChart. Connect it to my weekly step data and show the selected day below the chart. Use the existing app theme and keep the license header.

See [manual setup and privacy](docs/mcp.md) or [run MCP offline from this checkout](docs/mcp.md#offline-setup). For a single component, share its [Markdown reference](https://riffui.com/code/ActivityChart.md). For discovery, use the [LLM index](https://riffui.com/llms.txt), [JSON registry](https://riffui.com/registry.json) or [HTML catalog](https://riffui.com/components/all/).

## Contribute

Read the [contribution guide](CONTRIBUTING.md) to run [the checks](scripts/check.mjs) and [refresh the index](scripts/catalog.mjs). For sensitive reports, follow [SECURITY.md](SECURITY.md).

## License

Use the components and screens in personal and commercial projects under the [MIT License](LICENSE). Keep the copyright and permission notice with copies or substantial portions of the code. [Third-party marks and credits](NOTICES.md) have separate terms.
