# Build from a screen

Each screen in [examples](../examples) is a default export. It uses local state, React Native views and a few components from [native](../native). Try the [live templates](https://riffui.com/templates/) to pick a layout or start with the dashboard below.

<a href="https://riffui.com/templates/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/screens-dark.png">
    <img width="100%" src="../assets/screens-light.png" alt="Analytics dashboard, Orbit storefront and monthly spending screens">
  </picture>
</a>

## Run the dashboard

Copy these four files into your app and keep the two folders side by side.

```text
src/
  examples/
    StudioDashboard.tsx
  native/
    AreaChart.tsx
    KPIGroup.tsx
    SegmentedControl.tsx
```

Save this route beside the two folders, for example as `src/DashboardRoute.tsx`. Place it in a navigator that gives the screen a bounded height and handles the device’s safe area.

```tsx
import { useColorScheme } from 'react-native'
import StudioDashboard from './examples/StudioDashboard'

export default function DashboardRoute() {
  const dark = useColorScheme() === 'dark'
  return <StudioDashboard dark={dark} accent="#ff5425" radius={16} />
}
```

Switch between Week and Year, select Orders, then tap a point on the chart. The totals and channel breakdown follow your selection. To connect your own data, replace the sample arrays in `StudioDashboard` and keep the labels and values aligned.

## Screen files

Each section links to the screen and its complete list of local imports.

### Dashboard

[StudioDashboard.tsx](../examples/StudioDashboard.tsx) · [Live preview](https://riffui.com/templates/?screen=StudioDashboard)

Compare traffic, orders and returns over two time ranges. Copy [KPIGroup](../native/KPIGroup.tsx), [SegmentedControl](../native/SegmentedControl.tsx) and [AreaChart](../native/AreaChart.tsx).

### Storefront

[DropShop.tsx](../examples/DropShop.tsx) · [Live preview](https://riffui.com/templates/?screen=DropShop)

Choose a product and size, open the detail view and inspect the local shopping bag. Copy [ItemCardGroup](../native/ItemCardGroup.tsx), [SegmentedControl](../native/SegmentedControl.tsx) and [Button](../native/Button.tsx).

### Finance

[LedgerScreen.tsx](../examples/LedgerScreen.tsx) · [Live preview](https://riffui.com/templates/?screen=LedgerScreen)

Switch between expenses and income, then compare categories. Copy [SegmentedControl](../native/SegmentedControl.tsx), [BarChart](../native/BarChart.tsx) and [Checkbox](../native/Checkbox.tsx).

### Sales pipeline

[PipelineScreen.tsx](../examples/PipelineScreen.tsx) · [Live preview](https://riffui.com/templates/?screen=PipelineScreen)

Move deals through the pipeline and reset the board. Copy [Kanban](../native/Kanban.tsx) and [Button](../native/Button.tsx).

### Inbox

[StudioMail.tsx](../examples/StudioMail.tsx) · [Live preview](https://riffui.com/templates/?screen=StudioMail)

Open threads, draft replies and archive messages. Copy [ChatListView](../native/ChatListView.tsx) and [Button](../native/Button.tsx).

### Support chat

[SupportChat.tsx](../examples/SupportChat.tsx) · [Live preview](https://riffui.com/templates/?screen=SupportChat)

Try suggested questions and local replies about a studio booking. Copy [ChatConversation](../native/ChatConversation.tsx) and [Button](../native/Button.tsx).

### Action review

[AgentReview.tsx](../examples/AgentReview.tsx) · [Live preview](https://riffui.com/templates/?screen=AgentReview)

Select drafts and review a proposed action before accepting or declining. Copy [ApprovalCard](../native/ApprovalCard.tsx), [ChatMessage](../native/ChatMessage.tsx) and [Button](../native/Button.tsx).

## Before shipping

Replace sample data, connect your navigation and services, and verify scrolling on small devices. Try both orientations and color schemes with long labels and larger system text. Preserve the license headers when moving files or changing import paths.

[Component guide](components.md) · [MCP guide](mcp.md) · [All components](../CATALOG.md)
