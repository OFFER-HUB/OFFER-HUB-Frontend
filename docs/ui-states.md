# UI states

What every status is called, what colour it has and what it tells each side to do (sections 1 to 9), and which components to use while data loads, is empty or fails (section 10).

The words come from the [glossary](standards/glossary.md). The code is [`status-map.ts`](../src/constants/status-map.ts), shown by [`StatusBadge`](../src/components/ui/StatusBadge.tsx). A change to one changes the other in the same pull request; a unit test compares sections 3 to 6 with the code.

## 1. Status map rules

1. **Never render a raw enum.** `ESCROW_FUNDED` must not reach the screen, not even as a fallback.
2. **One map.** Every badge and helper line reads from it. No screen keeps its own labels or colours.
3. **Unknown value:** show "Updating…" in the neutral tone and log one console warning per value. Never throw, and never leave the badge empty.
4. **Internal steps use the label of the step the user knows.** `ESCROW_CREATING` reads "Securing funds".
5. **The label is the same for both sides; the helper is not.** The helper says what this person can do now. If there is nothing to do, it says who acts next.
6. **Colour is never the only signal.** The label always carries the meaning.
7. **Admin screens** may show the raw value in a secondary line, next to the label and never instead of it.
8. **Helpers do not count time.** They give the rule ("within 72 hours"); the time left comes from the deadline the API sends, in the [glossary format](standards/glossary.md#6-time-and-deadlines).

## 2. Tones

| Tone | Tokens | When to use |
|---|---|---|
| `neutral` | `--color-tone-neutral-fg`, `--color-tone-neutral-bg` | Waiting for an answer, or over with nothing to do |
| `warning` | `--color-tone-warning-fg`, `--color-tone-warning-bg` | Someone has to act before a deadline |
| `info` | `--color-tone-info-fg`, `--color-tone-info-bg` | A step is being processed, or there is something new to read |
| `primary` | `--color-tone-primary-fg`, `--color-tone-primary-bg` | Active and going as planned |
| `danger` | `--color-tone-danger-fg`, `--color-tone-danger-bg` | Late, failed or in dispute |
| `success` | `--color-tone-success-fg`, `--color-tone-success-bg` | Finished well, or money is ready to collect |

The tokens live in `src/app/globals.css`, with a `.dark` value each. Text on its background needs a contrast of at least 4.5:1. `danger` is the tone the design system calls "error".

## 3. Orders

| API value | Label | Tone | Helper (client) | Helper (freelancer) |
|---|---|---|---|---|
| `ORDER_CREATED`, `FUNDS_RESERVED` | Awaiting payment | warning | Pay within 72 hours to start the order. | Waiting for the client to pay. Start working once the payment is locked. |
| `ESCROW_CREATING`, `ESCROW_FUNDING` | Securing funds | info | Sign in your wallet to finish locking the payment. | The client is locking the payment. Start working once it is done. |
| `IN_PROGRESS`, `ESCROW_FUNDED` | In progress | primary | The freelancer is working. You will review the delivery next. | Deliver the work before the due date. |
| `LATE` (derived) | Late | danger | The delivery is late. Message the freelancer to agree on the next step. | The due date has passed. Deliver now or message the client. |
| `DELIVERED` | In review | warning | Review the delivery before the review time ends. | Waiting for the client to review your delivery. |
| `READY_TO_CLAIM` (derived) | Ready to claim | success | The review time is over. The freelancer can claim the payment. | The review time is over. Claim your payment. |
| `REVISION_REQUESTED` | Changes requested | info | Waiting for the freelancer to send a new delivery. | Read the changes the client asked for and deliver again. |
| `RELEASE_REQUESTED`, `RELEASED` | Releasing | info | The payment is on its way to the freelancer. Nothing to do. | The payment is on its way to you. Nothing to do. |
| `REFUND_REQUESTED` | Refunding | info | The refund is on its way to your wallet. Nothing to do. | The payment is going back to the client. Nothing to do. |
| `DISPUTED` | In dispute | danger | Add your evidence. An arbiter will decide using the order record. | Add your evidence. An arbiter will decide using the order record. |
| `COMPLETED` | Completed | success | The freelancer was paid. Leave a review. | You were paid. Leave a review. |
| `REFUNDED` | Refunded | neutral | The payment went back to your wallet. | The payment went back to the client. |
| `CANCELLED` | Cancelled | neutral | Cancelled before payment. You were not charged. | Cancelled before payment. Do not start any work. |
| `EXPIRED` | Expired | neutral | The time to pay ran out. You were not charged. | The client did not pay in time. Do not start any work. |
| `CLOSED` (old orders only) | Closed | neutral | This order is closed. Nothing to do. | This order is closed. Nothing to do. |

- **Derived values** are not API statuses. The API sends `late` and `claimable` next to `status`: `late` turns "In progress" into "Late", and `claimable` turns "In review" into "Ready to claim".
- **"Releasing" and "Refunding"** are short steps while the chain transaction is recorded, so they are not shown as "In review" or "In dispute".
- **`CLOSED`** only exists on old orders the API could not classify. They may have been paid or refunded, so the label does not say which.
- **Progress.** The order page has six steps: Agreed, Funded, In progress, Delivered, Approved, Paid. [`resolveOrderProgress`](../src/lib/orders/progress.ts) decides the step. A dispute, a refund, a cancellation or an expiry keeps the last step reached and adds a mark to it. The only way back is a round of changes: the order returns to "In progress" with "Rev 1/2". A release approves and pays at once, so the order goes from "Delivered" to "Paid".
- Deadlines: 72 hours to pay; 5 days to review, or 7 above 500 USDC, with one extension of 3 days. The numbers belong to the API.

## 4. Jobs

The API model is `Offer`. A freelancer sees the helper on the job page.

| API value | Label | Tone | Helper (client) | Helper (freelancer) |
|---|---|---|---|---|
| `PENDING` (not used today) | Draft | neutral | Publish the job to receive proposals. | This job is not published yet. |
| `ACTIVE` | Open | primary | Read the proposals and choose a freelancer. | Send your proposal before the deadline. |
| `HIRING` | Hiring | warning | You chose a freelancer. Pay the order to confirm the hire. | The client chose a freelancer. This job takes no new proposals for now. |
| `FILLED`, `COMPLETED` (old jobs only) | Filled | success | You hired a freelancer. Follow the work in your orders. | Someone was hired. Look for another open job. |
| `CLOSED` | Closed | neutral | This job takes no more proposals. | The client closed this job. Look for another open job. |
| `EXPIRED` | Expired | neutral | The deadline passed with no hire. Post the job again if you still need it. | The deadline passed. Look for another open job. |

## 5. Proposals

The API model is `Application`.

| API value | Label | Tone | Helper (client) | Helper (freelancer) |
|---|---|---|---|---|
| `PENDING` | Sent | neutral | Read the proposal, then shortlist, choose or decline it. | Waiting for the client to answer. |
| `SHORTLISTED` | Shortlisted | info | On your shortlist. Choose this freelancer or keep comparing. | You are on the client's shortlist. Waiting for their decision. |
| `CHOSEN` | Chosen | warning | Waiting for your payment. Pay within 72 hours to confirm the hire. | The client chose you. Waiting for them to lock the payment. |
| `ON_HOLD` | On hold | warning | On hold while you pay the freelancer you chose. It comes back if that hire falls through. | On hold — the client chose another proposal and is paying. If they don't pay within 72 hours, your proposal becomes active again. |
| `HIRED`, `ACCEPTED` (old value) | Hired | success | You hired this freelancer. Follow the work in your orders. | You were hired. Open the order to start. |
| `REJECTED` | Declined | neutral | You declined this proposal, or hired someone else. | The client went with another option. Look for another open job. |
| `WITHDRAWN` | Withdrawn | neutral | The freelancer withdrew this proposal. | You withdrew this proposal. |

## 6. Service requests

The API model is `ServiceRequest`.

| API value | Label | Tone | Helper (client) | Helper (freelancer) |
|---|---|---|---|---|
| `REQUESTED` | Requested | neutral | Waiting for the freelancer to answer, up to 48 hours. | Accept or decline within 48 hours. |
| `ACCEPTED` | Accepted | success | The freelancer accepted. Pay the order to start the work. | You accepted. The work starts when the client pays. |
| `DECLINED` | Declined | neutral | The freelancer declined. Look for another service. | You declined this request. |
| `CANCELLED` | Cancelled | neutral | You cancelled this request. | The client cancelled this request. |
| `EXPIRED` | Expired | neutral | The freelancer did not answer in time. Send a new request or look for another service. | The time to answer ran out. |

## 7. Deliveries

The API model is `Delivery`. An order can have several: each round of changes brings the next number.

| API value | Label | Tone | Helper (client) | Helper (freelancer) |
|---|---|---|---|---|
| `SUBMITTED` | Awaiting review | warning | Review this delivery before the review time ends. | Waiting for the client to review this delivery. |
| `CHANGES_REQUESTED` | Changes requested | info | You asked for changes. They come in the next delivery. | Read the changes the client asked for and deliver again. |
| `APPROVED` | Approved | success | You approved this delivery. | The client approved this delivery. |
| `AUTO_APPROVED` | Claimed after review window | success | The review time ended without an answer, so the freelancer claimed the payment. | The review time ended without an answer and you claimed the payment. |
| `DISPUTED` | In dispute | danger | This delivery is part of an open dispute. | This delivery is part of an open dispute. |

## 8. Payouts

In the UI a payout is a **withdrawal to bank**. Only the freelancer sees it, so there is no client helper.

| API value | Label | Tone | Helper (client) | Helper (freelancer) |
|---|---|---|---|---|
| `AWAITING_SIGNATURE` | Waiting for your signature | warning | Not shown | Sign in your wallet to send the money to your bank. |
| `PENDING`, `PROCESSING` | In progress | info | Not shown | The money is on its way to your bank. Nothing to do. |
| `ON_HOLD` | Under review | warning | Not shown | BlindPay is reviewing this withdrawal. We will tell you when it moves. |
| `COMPLETED` | Completed | success | Not shown | The money was sent to your bank account. |
| `FAILED` | Failed | danger | Not shown | The withdrawal did not go through. Check your bank details and try again. |
| `REFUNDED` | Returned to wallet | neutral | Not shown | The bank did not take the money, so it went back to your wallet. Try again when you are ready. |
| `CANCELLED` | Kept in your wallet | neutral | Not shown | The money stayed in your wallet. Withdraw it whenever you want. |

## 9. Identity verification

Say "identity verification" in the UI, not "KYC". Only the freelancer needs it, to withdraw to a bank account. The API turns BlindPay's raw status into these six values; the raw one never reaches the screen.

| API value | Label | Tone | Helper (client) | Helper (freelancer) |
|---|---|---|---|---|
| `NOT_STARTED` | Not started | neutral | Not shown | Verify your identity to withdraw to your bank account. |
| `TERMS_PENDING` | Accept the terms | warning | Not shown | Accept BlindPay's terms to send your verification. |
| `VERIFYING` | Verifying | info | Not shown | BlindPay is checking your details. In Colombia it can take one business day. |
| `MORE_INFO_NEEDED` | More information needed | warning | Not shown | Answer BlindPay's questions. Withdrawals to your bank are paused until you do. |
| `VERIFIED` | Verified | success | Not shown | You can withdraw to your bank account. |
| `NOT_APPROVED` | Not approved | danger | Not shown | BlindPay did not approve your verification. Contact support to see your options. |

A person can be `VERIFIED` and still have an open request from BlindPay (raw status `approved_rfi`). Keep the "Verified" badge and show the request and its deadline next to it.

## 10. Loading, empty and error components

All pages that fetch data or display lists MUST use these components to handle different states consistently.

### LoadingState

Used when content is being loaded.

```tsx
import { LoadingState, Skeleton, CardSkeleton, ListItemSkeleton } from "@/components/ui/LoadingState";

// Basic loading
<LoadingState message="Loading services..." />

// Card variant (with neumorphic styling)
<LoadingState variant="card" message="Loading..." />

// Inline variant (for smaller areas)
<LoadingState variant="inline" message="Loading..." />

// Fullscreen variant (for page transitions)
<LoadingState variant="fullscreen" message="Loading application..." />

// Skeleton placeholders
<CardSkeleton />
<ListItemSkeleton />
<Skeleton variant="text" className="w-1/2 h-4" />
<Skeleton variant="circular" className="w-10 h-10" />
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| message | string | "Loading..." | Text to display |
| variant | "default" \| "card" \| "inline" \| "fullscreen" | "default" | Visual style |

### EmptyState

Used when a list or content area has no items to display.

```tsx
import { EmptyState } from "@/components/ui/EmptyState";
import { ICON_PATHS } from "@/components/ui/Icon";

// Basic empty state
<EmptyState
  icon={ICON_PATHS.briefcase}
  message="No services found"
/>

// With title and action button
<EmptyState
  icon={ICON_PATHS.briefcase}
  title="No services yet"
  message="Create your first service to start receiving orders"
  actionLabel="Create Service"
  onAction={() => router.push("/app/freelancer/services/new")}
/>

// With link instead of button
<EmptyState
  icon={ICON_PATHS.chat}
  title="No messages"
  message="Start a conversation with a client"
  linkHref="/app/chat"
  linkText="Go to Messages"
/>

// Card variant
<EmptyState
  variant="card"
  icon={ICON_PATHS.users}
  title="No orders"
  message="Orders will appear here"
/>
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| icon | string | required | Icon path from ICON_PATHS |
| title | string | - | Optional heading |
| message | string | required | Description text |
| actionLabel | string | - | Button text |
| onAction | () => void | - | Button click handler |
| linkHref | string | - | Link URL |
| linkText | string | - | Link text |
| variant | "default" \| "card" | "default" | Visual style |

### ErrorState

Used when an error occurs while loading or processing data.

```tsx
import { ErrorState } from "@/components/ui/ErrorState";

// Basic error with retry
<ErrorState
  message="Failed to load services"
  onRetry={() => refetch()}
/>

// Custom title and retry label
<ErrorState
  title="Connection Error"
  message="Unable to connect to the server. Please check your internet connection."
  onRetry={() => refetch()}
  retryLabel="Retry Connection"
/>

// Inline variant (for sections within a page)
<ErrorState
  variant="inline"
  message="Failed to load orders"
  onRetry={() => refetchOrders()}
/>

// Card variant
<ErrorState
  variant="card"
  title="Error"
  message="Something went wrong"
  onRetry={handleRetry}
/>
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| title | string | "Something went wrong" | Error heading |
| message | string | "An error occurred..." | Error description |
| onRetry | () => void | - | Retry button handler |
| retryLabel | string | "Try Again" | Retry button text |
| variant | "default" \| "card" \| "inline" | "default" | Visual style |

### LoadingSpinner

Used for inline loading indicators.

```tsx
import { LoadingSpinner } from "@/components/ui/Icon";

// Different sizes
<LoadingSpinner size="sm" />  // 16px
<LoadingSpinner size="md" />  // 20px (default)
<LoadingSpinner size="lg" />  // 24px
<LoadingSpinner size="xl" />  // 32px

// With custom color
<LoadingSpinner className="text-primary" />
```

### Usage Guidelines

#### When to Use Each Component

| Scenario | Component |
|----------|-----------|
| Page is loading data | `LoadingState` |
| Section within page is loading | `LoadingState variant="inline"` |
| Full page transition | `LoadingState variant="fullscreen"` |
| List has no items | `EmptyState` |
| Search returned no results | `EmptyState` with search-related message |
| API request failed | `ErrorState` with retry |
| Network error | `ErrorState` with connection message |
| Button is submitting | `LoadingSpinner` inside button |

#### Standard Pattern for Data Fetching

```tsx
function MyListPage() {
  const [data, setData] = useState<Item[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function fetchData() {
    setIsLoading(true);
    setError(null);
    try {
      const result = await api.getData();
      setData(result);
    } catch (e) {
      setError("Failed to load data");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  // Loading state
  if (isLoading) {
    return <LoadingState message="Loading items..." />;
  }

  // Error state
  if (error) {
    return <ErrorState message={error} onRetry={fetchData} />;
  }

  // Empty state
  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={ICON_PATHS.list}
        title="No items"
        message="Create your first item to get started"
        actionLabel="Create Item"
        onAction={() => router.push("/new")}
      />
    );
  }

  // Success - render data
  return (
    <div>
      {data.map(item => <ItemCard key={item.id} item={item} />)}
    </div>
  );
}
```

### Pages Requiring State Components

#### Must Have EmptyState:
- Services list (`/app/freelancer/services`) - when no services
- Orders section in service detail - when no orders
- Disputes list (`/app/freelancer/disputes`) - when no disputes
- Chat list (`/app/chat`) - when no conversations
- Portfolio (`/app/freelancer/portfolio`) - when no portfolio items

#### Should Have Loading/Error States (when API integration is added):
- All list pages
- All detail pages
- All forms with async submission

### Accessibility

All state components include proper ARIA attributes:
- `role="status"` for loading states
- `role="alert"` for error states
- Proper `aria-label` on spinners
- Screen reader announcements for state changes

## 11. References

- [Glossary](standards/glossary.md) (`DOC-01`): the labels.
- Status map and badge: [#635](https://github.com/OFFER-HUB/OFFER-HUB-Frontend/issues/635) (`C-02`).
- Design system: [#691](https://github.com/OFFER-HUB/OFFER-HUB-Frontend/issues/691) (`DOC-12`).
- API repository, `docs/flows/`: `orders.md` (`DOC-02`), `hiring.md` (`DOC-03`) and `kyc.md`.
