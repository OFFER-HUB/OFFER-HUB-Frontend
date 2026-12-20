# Style Guide

## Design Philosophy

OFFER-HUB uses **Neumorphism**: soft surfaces that look raised or pressed, with three elevations and one brand colour. Landing and dashboard pages arrange cards in **Bento grids**. App pages use one of three [page templates](#page-templates).

Before you write a class, check in this order: a shared [component](#components), then a token from `src/app/globals.css`. [Hand-written values](#no-hand-written-shadow-colour-or-radius) are not allowed.

## Color Palette

### Primary Colors (Teal)

| Name | Hex | Usage |
|------|-----|-------|
| Primary | `#149A9B` | Main brand color, CTAs |
| Primary Alt | `#159A9C` | Alternative primary |
| Primary Hover | `#0d7377` | Hover states |
| Primary Hover Alt | `#0d6e6e` | Alternative hover |

### Secondary Colors

| Name | Hex | Usage |
|------|-----|-------|
| Secondary | `#002333` | Dark backgrounds, headers |
| Accent | `#15949C` | Accent elements, highlights |

### Neutrals

| Name | Hex | Usage |
|------|-----|-------|
| Text Primary | `#19213D` | Main text (light mode) |
| Text Secondary | `#6D758F` | Secondary text, captions |
| Border | `#B4B9C9` | Standard borders |
| Border Light | `#E1E4ED` | Subtle borders |
| Background | `#F1F3F7` | Page backgrounds (light) |
| Input | `#DEEFE7` | Input field backgrounds |

### State Colors

| Name | Hex | Usage |
|------|-----|-------|
| Success | `#16a34a` | Success messages, confirmations |
| Warning | `#d97706` | Warnings, cautions |
| Danger | `#DC2626` | Errors, destructive actions |
| Error | `#FF0000` | Old name. Use `danger` in new code |

As text, use `success-fg`, `warning-fg` and `danger`. Plain `success` and `warning` are too light to read on white.

| Surface | Light | Dark | Usage |
|---------|-------|------|-------|
| Surface | `#FFFFFF` | `#162033` | Cards, panels, raised controls |
| Background | `#F1F3F7` | `#0F172A` | Pages and inset wells |

### Gradients

| Name | Value | Usage |
|------|-------|-------|
| Hero Gradient | `linear-gradient(to right, #002333, #15949C)` | Hero sections, headers |

## CSS Variables

All colors are available as CSS variables via Tailwind's `@theme`:

```css
@theme {
  --color-primary: #149A9B;
  --color-secondary: #002333;
  /* ... */
}
```

Usage in Tailwind classes:
```html
<div class="bg-primary text-secondary border-border">
```

## Bento Grid Rules

Bento grids create visually interesting layouts with varying card sizes.

### Grid Structure

```html
<div class="grid grid-cols-4 gap-4">
  <div class="col-span-2 row-span-2">Large card</div>
  <div class="col-span-1">Small card</div>
  <div class="col-span-1">Small card</div>
  <div class="col-span-2">Wide card</div>
</div>
```

### Spacing Rules

| Element | Spacing |
|---------|---------|
| Grid gap | `gap-4` (16px) or `gap-6` (24px) |
| Card padding | `p-4` (16px) to `p-6` (24px) |
| Section margin | `my-8` (32px) to `my-12` (48px) |

### Card Sizes

| Size | Columns | Rows |
|------|---------|------|
| Small | 1 | 1 |
| Medium | 2 | 1 |
| Large | 2 | 2 |
| Wide | 3-4 | 1 |
| Tall | 1 | 2 |

### Responsive Breakpoints

```html
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
```

## Elevation

There are three. The values live in `src/app/globals.css` and change by themselves in dark mode.

| Class | Use it for | With | Light | Dark |
|-------|------------|------|-------|------|
| `shadow-raised` | Cards, panels, clickable list rows | `bg-surface` | 6px 6px 12px `#D1D5DB`, -6px -6px 12px `#FFFFFF` | `#0B1220`, `#182235` |
| `shadow-small` | Buttons and chips | `bg-surface` | 3px 3px 6px, same colours | same as raised |
| `shadow-inset` | Inputs, list wells, tab tracks, the pressed state | `bg-background` | inset 4px 4px 8px, inset -4px -4px 8px, same colours | same as raised |

- Every surface is raised or inset. A flat coloured block is a bug. Status chips are the exception: they are flat.
- Never put a raised card inside a raised card. Use an inset well inside the card, and small elements inside the well.
- The light always comes from the top left. Don't use coloured shadows or other angles.
- Don't give shadows to text or to each row of a plain table.

## Radius Scale

| Class | Size | Use for |
|-------|------|---------|
| `rounded-full` | - | Chips, badges, avatars, round icons |
| `rounded-2xl` | 16px | Cards, panels, dialogs |
| `rounded-xl` | 12px | Buttons, inputs, inset wells inside a card |
| `rounded-lg` | 8px | Small elements inside a well |

`rounded-3xl` and sizes such as `rounded-[28px]` are from older pages. Don't use them in new code.

## Type Scale

Marketing pages:

| Element | Class |
|---------|-------|
| H1 | `text-4xl font-bold` |
| H2 | `text-3xl font-semibold` |
| H3 | `text-2xl font-semibold` |
| H4 | `text-xl font-medium` |
| Body | `text-base` |
| Small | `text-sm` |

App pages use these sizes. They are tokens in `src/app/globals.css` and set the line height too:

| Class | Size / line | Weight | Use for |
|-------|-------------|--------|---------|
| `text-2xl` | 24 / 32px | bold | The page title, one per page |
| `text-title` | 17 / 24px | semibold | Panel titles |
| `text-body` | 15 / 22px | normal | Anything that explains what happens to money: refunds, disputes, release, timers, fees. Use it with `text-text-primary` |
| `text-helper` | 13 / 18px | normal | Hints and secondary sentences |
| `text-caption` | 12 / 16px | normal or semibold | Labels, badges, dates, hashes (`font-mono break-all`) |

- A sentence is never smaller than 13px, and nothing is smaller than 12px.
- Write labels in normal case, not in capitals.

The font stack is the system one:

```css
body {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}
```

## Buttons

Use `Button`, or `ButtonLink` when it goes to another page.

| Variant | Looks like | Use for |
|---------|------------|---------|
| `primary` | Teal, white text | The main action. One per view |
| `secondary` | Raised surface, teal text | Other actions |
| `tertiary` | Text only | Cancel, back, links in a panel |
| `danger` | Red, white text | Actions that delete or can't be undone |

`ghost` and `outline` still work as old names of `tertiary` and `secondary`.

| Size | Height | Use for |
|------|--------|---------|
| `md` | 44px | The default, and every main action on a phone |
| `sm` | 36px | Dense places on desktop. Add `min-h-11` if people tap it on a phone |

| State | What happens |
|-------|--------------|
| Hover | The colour gets darker |
| Active | `shadow-inset`, as if pressed |
| Focus | 2px teal ring |
| Disabled | 50% opacity, no hover |
| Loading | `loading` shows a spinner, disables the button and keeps the label |

## Status Tones

A status never picks its own colour. `StatusBadge` reads the tone from the status map, in [ui-states.md](ui-states.md#2-tones).

| Tone | Classes | Use for |
|------|---------|---------|
| neutral | `text-tone-neutral-fg bg-tone-neutral-bg` | Waiting, or over with nothing to do |
| warning | `text-tone-warning-fg bg-tone-warning-bg` | Someone must act before a deadline |
| info | `text-tone-info-fg bg-tone-info-bg` | Being processed, or new |
| primary | `text-tone-primary-fg bg-tone-primary-bg` | Active and going as planned |
| danger | `text-tone-danger-fg bg-tone-danger-bg` | Late, failed or in dispute. This is the "error" tone |
| success | `text-tone-success-fg bg-tone-success-bg` | Finished well, or money to collect |

Colour is never the only signal: the label says it too.

## Components

All in `src/components/ui/`.

| Component | Props | Do | Don't |
|-----------|-------|----|-------|
| `Button`, `ButtonLink` | `variant`, `size`, `fullWidth`, `iconLeft`, `iconRight`, `loading` (`Button` only) | Say what happens: "Release payment" | Put two `primary` buttons in one view |
| `Card` | `elevation` (`raised`, `small`, `inset`, `flat`), `padding` (`none`, `sm`, `md`, `lg`), `as`, `interactive` | Use `elevation="inset"` for a well inside a card | Nest raised cards |
| `StatusBadge` | `kind`, `status`, `size` | Pass the API value. For orders, `toDisplayStatus(order)` | Write the label or colour by hand |
| `Modal` | `isOpen`, `title`, `onClose`, `children` | Ask for one decision | Open a dialog from another dialog |
| `EmptyState` | `icon`, `message`, `title`, `linkHref` and `linkText`, or `actionLabel` and `onAction` | Offer the next step | Show it while loading or after an error |
| `ErrorState` | `title`, `message`, `onRetry`, `variant` | Offer a retry | Show the raw API error |
| `LoadingState`, `Skeleton` | `message`, `variant` | Use a skeleton in the shape of the content | Leave the screen empty |

When to use the last three: [ui-states.md](ui-states.md#9-loading-empty-and-error-components).

## Page Templates

Every app page is one of these three. They fit a phone of 390px with no sideways scroll, and what people tap is at least 44px tall.

### List

For orders, jobs, services and proposals.

```
Desktop                                      390px
┌ Title ─────────────────── [Primary] ┐      ┌ Title ──────────┐
│ [filter] [filter]          [search] │      │ [Primary]       │
│ ┌ row: title · meta ── badge ─────┐ │      │ [filters →]     │
│ ├ row ────────────────────────────┤ │      │ ┌ card ───────┐ │
│ └ row ────────────────────────────┘ │      │ │ title       │ │
│                      [‹ 1 2 3 ›]    │      │ │ meta  badge │ │
└─────────────────────────────────────┘      │ └─────────────┘ │
                                             │ [‹ 1 2 3 ›]     │
                                             └─────────────────┘
```

Rows are `Card interactive`. On a phone the filters scroll sideways inside their own row. Use `Pagination`, `EmptyState` and `ErrorState`.

### Detail

For a job, a service or a profile: something to read, with a few actions.

```
Desktop                                      390px
┌ ‹ Back · Title ───────────── badge ┐       ┌ ‹ Back ─────────┐
│ ┌ content ────────┐ ┌ side info ─┐ │       │ Title · badge   │
│ │                 │ │ facts      │ │       │ ┌ content ────┐ │
│ │                 │ │ [Primary]  │ │       │ └─────────────┘ │
│ └─────────────────┘ └────────────┘ │       │ ┌ side info ──┐ │
└────────────────────────────────────┘       │ │ [Primary]   │ │
                                             │ └─────────────┘ │
                                             └─────────────────┘
```

List and Detail have no layout component yet. Build them with `Card` and a grid.

### Workspace

For orders and messages: two people take turns. The components are in `src/components/workspace/`, and `/labs/workspace` shows every slot. The order page uses it (`src/components/orders/workspace/`). What each side reads and can do in every order state is a table, [`order-panels.ts`](../src/constants/order-panels.ts): change the copy there, not in the component. The page follows the order by itself ([`useOrderLiveUpdates`](../src/hooks/useOrderLiveUpdates.ts)): it reads the order again on every event of `GET /orders/:id/stream`, and every 30 seconds while that stream is unavailable.

```
Desktop (820px and up)                       390px
┌ header: ‹ All orders · title ─ badge ┐     ┌ header · badge ─┐
│ ┌ action banner ───────── [Primary] ┐│     │ ┌ banner ─────┐ │
│ progress ─────────────────────────── │     │ │ [Primary]   │ │
│ ┌ main (8 of 12) ──┐ ┌ side (4) ───┐ │     │ └─────────────┘ │
│ │                  │ │ sticky      │ │     │ amount·deadline │
│ └──────────────────┘ └─────────────┘ │     │ progress        │
└──────────────────────────────────────┘     │ main            │
                                             │ side panel      │
                                             └─────────────────┘
```

| Component | Use for |
|-----------|---------|
| `WorkspaceLayout` | The slots: `header`, `actionBanner`, `asideSummary`, `progress`, `main`, `aside`. `variant="fullHeight"` for pages that don't scroll, such as messages |
| `WorkspaceHeader` | Back link, title, subtitle and status badge |
| `ActionBanner` | Who must act next. `your-turn` (its title starts with "Your move:"), `waiting`, `danger`, `info` |
| `AsideCard` | A card of the side panel |

- `asideSummary` only shows below 820px, so keep it read-only.
- Below 820px the main button must be visible without scrolling on a 390×844 screen: cards are 12px apart with 16px padding, the title is 20px with three lines at most, and the order progress is one row. `e2e/order-mobile.spec.ts` checks it.
- Put the layout directly inside the app shell, which already gives the side padding.

## No Hand-written Shadow, Colour or Radius

Use a component or a token. Three ESLint rules check it, set up in [`eslint.config.mjs`](../eslint.config.mjs). Run them with `npm run lint`.

| Rule | Rejects | Use instead | Where |
|------|---------|-------------|-------|
| [`local/no-raw-style`](../eslint-rules/no-raw-style.mjs) | `shadow-[3px_3px_6px_#ccc]`, `text-[#111827]`, `fill="#fff"` | `shadow-small`, `text-text-primary`, `currentColor` | `src/components/` `orders`, `escrow`, `payout`, `kyc`, `bank-accounts`, `settings`, `workspace`, `service-requests`, `jobs`, `scope`, `services/service-form`; the orders pages; the workspace demo |
| [`local/min-text-size`](../eslint-rules/min-text-size.mjs) | `text-[10px]` and anything below 12px | `text-caption`, or `text-helper` for a sentence | The same, without `settings` |
| `no-restricted-imports` | Mock data from `@/data/*` | The API, or `src/content/` for static copy | All of `src/`, except tests |

No rule checks the radius. Look for it in review.

Older pages still have hand-written values, and the recipes in `src/lib/styles.ts` marked `@deprecated` are only for them. When you change one of those pages, move what you touch to the components. When a folder is clean, add it to the rules.

**Exceptions:** third-party UI that can't read our tokens, such as the Stellar Wallets Kit dialog, the Cloudflare Turnstile widget and brand logos. Charts use `var(--color-…)`.

## Focus States

### Accessibility Requirements

All interactive elements must have visible focus states:

```css
.interactive-element:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
```

### Focus Ring Utility

```html
<button class="focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
  Click me
</button>
```

## Dark Mode

The app is light. The dark values exist for every token, and apply when `<html>` has the `.dark` class, but **nothing sets that class yet**: there is no switch, and the system setting is ignored. Still check your change with it, so the theme can be turned on later.

```js
document.documentElement.classList.add("dark"); // in the browser console
```

### Color Contrast

Ensure minimum contrast ratios:
- Normal text: 4.5:1
- Large text: 3:1
- UI components: 3:1

Known gaps: white on `primary`, used by the main button, is 3.4:1. `text-secondary` on `background` is 4.1:1, so use `text-text-primary` for important text in an inset well.

### Dark Mode Variables

Colors automatically adapt in dark mode:
- Use `bg-surface` and `bg-background`, not `bg-white`
- Use `text-text-primary` and `text-text-secondary`
- Use `border-border` for visible borders

## Example Component

```tsx
function BentoCard({ title, children, size = "medium" }: BentoCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl p-6 bg-surface shadow-raised",
        size === "large" && "col-span-2 row-span-2",
        size === "wide" && "col-span-2",
        size === "tall" && "row-span-2"
      )}
    >
      <h3 className="text-xl font-semibold text-text-primary mb-4">{title}</h3>
      <div className="text-text-secondary">{children}</div>
    </div>
  );
}
```
