# Glossary

> Source of truth for every user-facing word. Code identifiers may keep API names; UI text must not.

## 1. How to use this document

- **Who follows it:** all UI copy, emails, notifications and help docs. The UI is written in English; the Spanish column is for support, help docs and future translation.
- **What it does not cover:** code. Types, routes, API fields and database models keep their names (`Offer`, `Application`, `buyerId`, `sellerId`). Admin screens may keep Buyer and Seller.
- **How to change it:** open a PR that edits this file and the [change log](#9-change-log), with the product owner's approval. Change the copy after the word is approved here, not before.
- **Related work:** the copy lint and the copy changes are [#633](https://github.com/OFFER-HUB/OFFER-HUB-Frontend/issues/633) (`C-01`). Moving strings to translation files is [#638](https://github.com/OFFER-HUB/OFFER-HUB-Frontend/issues/638) (`C-05`).
- **`TBD`:** a Spanish term the product owner has not approved yet. The word in brackets is only a proposal; do not publish it until the `TBD` is gone.

## 2. Modes and roles

A **mode** is what you are doing now. A **role** is your side of one order. The same person can be in Working mode and still be the client of an order.

| Concept | Variants in the app today | UI label (EN) | Spanish | Rule |
|---|---|---|---|---|
| Hiring mode | Client, Client mode | **Hiring** | Contratar | Mode switch and page titles: "Hiring · Orders". The stored value stays `client` |
| Working mode | Freelancer, Freelancer mode | **Working** | Trabajar | Mode switch and page titles: "Working · Home". The stored value stays `freelancer` |
| The side that pays | Buyer, Client, "Purchase (Client)" | **Client** | Cliente | Role in an order. Never "Buyer" |
| The side that does the work | Seller, Freelancer, Specialist, Talent, "Sale (Freelancer)" | **Freelancer** | Freelancer | Role in an order. Never "Seller" or "Specialist". "Talent" only in "Find talent" |

Example files: [`mode-store.ts`](../../src/stores/mode-store.ts), [`order-panels.ts`](../../src/constants/order-panels.ts), [`OrderDeliverablesCard.tsx`](../../src/components/orders/OrderDeliverablesCard.tsx), [`dispute.ts`](../../src/constants/dispute.ts).

## 3. Objects

| Concept | API model | Variants in the app today | UI label (EN) | Spanish | Rule |
|---|---|---|---|---|---|
| What a client needs done | `Offer` | Offer, Job Offer, Project Offer | **Job** | Trabajo | "Post a job", "My jobs", "Find work". An offer is a price proposal elsewhere, so never use it here |
| What a freelancer sells | `Service` | Service, service offering | **Service** | Servicio | "New service", "My services" |
| A freelancer's answer to a job | `Application` | Application, Proposal | **Proposal** | Propuesta | "Send proposal", "Proposals" |
| A client asking for a service | `ServiceRequest` | Hire, "Hire This Service" | **Request** | Solicitud | "Request this service". Nothing is hired until the freelancer accepts and the client pays |
| The agreement being paid for | `Order` | Order, Purchase, Sale, Project Order, Service Order | **Order** | Pedido | One word for both sides. Its origin reads "From a job", "From a service" or "Direct order" |
| Work handed in for review | `Delivery` | Deliverables, files, "work complete" | **Delivery** | Entrega | Numbered: "Delivery 1", "Delivery 2" |
| A part of an order with its own amount | `Milestone` | Milestone | **Milestone** | Hito | |
| A disagreement an arbiter decides | `Dispute` | Dispute | **Dispute** | Disputa | Opening one is "Open a dispute" |
| A rating after an order | `Review` | Review, rating | **Review** | TBD (Reseña) | |
| USDC sent to a bank account | `Payout` | Payout, Withdrawal | **Withdrawal to bank** | TBD (Retiro a banco) | |
| The user's own Stellar wallet | `Wallet` | Wallet | **Wallet** | Wallet | Always the user's: "your wallet". Stays in English |

Short forms of the same words: the client "posts" a job, the freelancer "sends" a proposal, the client "approves" a delivery.

## 4. Statuses

One label per status, in sentence case. Only the words live here: the colour and helper text per role belong in [`ui-states.md`](../ui-states.md) ([#634](https://github.com/OFFER-HUB/OFFER-HUB-Frontend/issues/634), `DOC-10`).

### Order

| API value | UI label (EN) | Spanish |
|---|---|---|
| `ORDER_CREATED`, `FUNDS_RESERVED` | Awaiting payment | TBD (Pago pendiente) |
| `ESCROW_CREATING`, `ESCROW_FUNDING` | Securing funds | TBD (Asegurando los fondos) |
| `IN_PROGRESS`, `ESCROW_FUNDED` | In progress | TBD (En curso) |
| `DELIVERED` | In review | TBD (En revisión) |
| `REVISION_REQUESTED` | Changes requested | TBD (Cambios solicitados) |
| `RELEASE_REQUESTED`, `RELEASED` | Releasing | TBD (Liberando el pago) |
| `REFUND_REQUESTED` | Refunding | TBD (Reembolsando) |
| `DISPUTED` | In dispute | TBD (En disputa) |
| `COMPLETED` | Completed | TBD (Completado) |
| `REFUNDED` | Refunded | TBD (Reembolsado) |
| `CANCELLED` | Cancelled | TBD (Cancelado) |
| `EXPIRED` | Expired | TBD (Vencido) |
| `CLOSED` (old orders only) | Closed | TBD (Cerrado) |

### Job

| API value | UI label (EN) | Spanish |
|---|---|---|
| `PENDING` (not used today) | Draft | TBD (Borrador) |
| `ACTIVE` | Open | TBD (Abierto) |
| `HIRING` | Hiring | TBD (Contratando) |
| `FILLED`, `COMPLETED` (old jobs only) | Filled | TBD (Cubierto) |
| `CLOSED` | Closed | TBD (Cerrado) |
| `EXPIRED` | Expired | TBD (Vencido) |

### Proposal

| API value | UI label (EN) | Spanish |
|---|---|---|
| `PENDING` | Sent | TBD (Enviada) |
| `SHORTLISTED` | Shortlisted | TBD (Preseleccionada) |
| `CHOSEN` | Chosen | TBD (Elegida) |
| `ON_HOLD` | On hold | TBD (En espera) |
| `HIRED`, `ACCEPTED` (old value) | Hired | TBD (Contratada) |
| `REJECTED` | Declined | TBD (Rechazada) |
| `WITHDRAWN` | Withdrawn | TBD (Retirada) |

### Request

| API value | UI label (EN) | Spanish |
|---|---|---|
| `REQUESTED` | Requested | TBD (Enviada) |
| `ACCEPTED` | Accepted | TBD (Aceptada) |
| `DECLINED` | Declined | TBD (Rechazada) |
| `CANCELLED` | Cancelled | TBD (Cancelada) |
| `EXPIRED` | Expired | TBD (Vencida) |

### Withdrawal to bank

| API value | UI label (EN) | Spanish |
|---|---|---|
| `AWAITING_SIGNATURE` | Waiting for your signature | TBD (Falta tu firma) |
| `PENDING`, `PROCESSING` | In progress | TBD (En curso) |
| `ON_HOLD` | Under review | TBD (En revisión) |
| `COMPLETED` | Completed | TBD (Completado) |
| `FAILED` | Failed | TBD (Fallido) |
| `REFUNDED` | Returned to wallet | TBD (Devuelto a tu wallet) |
| `CANCELLED` | Kept in your wallet | TBD (Se quedó en tu wallet) |

`REFUNDED` reads "Returned to wallet" because the bank sent the money back to the freelancer. "Refunded" is only for an order whose money went back to the client.

### Identity verification

| API value | UI label (EN) | Spanish |
|---|---|---|
| `NOT_STARTED` | Not started | TBD (Sin empezar) |
| `TERMS_PENDING` | Accept the terms | TBD (Acepta los términos) |
| `VERIFYING` | Verifying | TBD (Verificando) |
| `MORE_INFO_NEEDED` | More information needed | TBD (Falta información) |
| `VERIFIED` | Verified | TBD (Verificado) |
| `NOT_APPROVED` | Not approved | TBD (No aprobado) |

Say "identity verification" in UI text, not "KYC".

## 5. Money

- **Format:** `$300.00 USDC`: dollar sign, thousands separator, two decimals, currency. `$1,250.50 USDC`, never `$1250.5` or `$300 USD`.
- **First mention in a view** carries "USDC". Table cells may drop it when the column header says "USDC".
- **Local currency:** ISO code, then the amount: `MXN 4,812.30`.
- **Never "balance" for money on the platform.** OfferHub holds none. Say where the money is: "in your wallet", "in escrow", "available to withdraw".
- **Fees**, always by name: "platform fee 5%", "network fee 0.3%", "BlindPay fee".

In code, every amount goes through [`formatUsdc`](../../src/lib/money.ts): `$300.00 USDC`, or `300.00 USDC` with `compact` for rows, chips and tight cards, or `$300` with `short` for buttons (cents only when there are some). A missing amount shows as "—". Only a bank withdrawal quote shows local currency.

## 6. Time and deadlines

- **Close deadlines are relative:** "Due today", "Due in 2 days", "2 days late". Use hours under 24 hours: "5 hours left".
- **Absolute dates** go through [`date-formatters.ts`](../../src/lib/date-formatters.ts), which follows the user's date format and time zone. Never format a date by hand.
- **When money depends on a deadline**, show both: "Due in 2 days · Mar 5, 2027, 02:30 PM".
- The API sends UTC. Show the user's time zone, and name the zone if the text leaves the app (emails, exports).

## 7. Forbidden words

The copy lint reads the block below, so it must stay valid JSON and be the only `json` block in this file.

- `word`: the forbidden text. Matched as a whole word, with this exact capitalisation, plus its plural in "s".
- `use`: what to write instead.
- `except`: phrases where it is allowed.

The lint is `npm run lint:copy` ([`check-copy.mjs`](../../scripts/check-copy.mjs)) and runs in CI. It reads UI text only, and skips tests, seed data and the admin screens. In code, take labels from [`glossary.ts`](../../src/constants/glossary.ts).

```json
[
  { "word": "Job Offer", "use": "Job", "except": [] },
  { "word": "Project Offer", "use": "Job", "except": [] },
  { "word": "Project Order", "use": "From a job", "except": [] },
  { "word": "Service Order", "use": "From a service", "except": [] },
  { "word": "Offer", "use": "Job", "except": ["Offer Hub"] },
  { "word": "Application", "use": "Proposal", "except": ["Web Application", "Application error"] },
  { "word": "Buyer", "use": "Client", "except": [] },
  { "word": "Seller", "use": "Freelancer", "except": [] },
  { "word": "Specialist", "use": "Freelancer", "except": [] },
  { "word": "Talent", "use": "Freelancer", "except": ["Find Talent"] },
  { "word": "talent", "use": "freelancer", "except": ["Find talent", "find talent"] },
  { "word": "Purchase", "use": "Order", "except": ["Purchase goods and services"] },
  { "word": "OfferHub balance", "use": "your wallet", "except": [] },
  { "word": "your balance", "use": "your wallet", "except": [] },
  { "word": "Your Balance", "use": "Your wallet", "except": [] },
  { "word": "platform balance", "use": "your wallet", "except": [] }
]
```

Lower-case "offer", "order" and "application" are not listed, because they are often right: "what we offer", "sort order", "a web application". Reviewers check those by hand.

## 8. Spanish notes

- **Address:** tú, as in the [QA guide in Spanish](../qa/es/README.md). TBD: the product owner still has to confirm it for the whole product.
- **Stays in English:** USDC, wallet, freelancer, escrow, and product names (Stellar, BlindPay, Freighter, Lobstr, xBull).
- **Gender agreement:** statuses follow the noun. An order (el pedido) is "Cancelado"; a proposal or a request (la propuesta, la solicitud) is "Cancelada".

## 9. Change log

| Date | Change | Issue |
|---|---|---|
| 2026-12-19 | Amounts: one formatter, and a compact format | [#637](https://github.com/OFFER-HUB/OFFER-HUB-Frontend/issues/637) |
| 2026-12-19 | "your balance" and "platform balance" are forbidden | [#636](https://github.com/OFFER-HUB/OFFER-HUB-Frontend/issues/636) |
| 2026-12-19 | Withdrawal labels now match the [status map](../ui-states.md#7-payouts) | [#634](https://github.com/OFFER-HUB/OFFER-HUB-Frontend/issues/634) |
| 2026-12-19 | First version | [#632](https://github.com/OFFER-HUB/OFFER-HUB-Frontend/issues/632) |
