---
slug: margin-and-settlement
title: Margin, Settlement, Delivery & Exercise
part: market
topics: [mk.margin]
---

# Margin, Settlement, Delivery & Exercise

## Futures margin is not securities margin

The most important sentence in this section: futures margin is a **performance bond**, not a
partial payment and not a loan. Nothing is borrowed, so **no interest is charged**, and the
customer retains ownership of the deposited funds. Securities margin is a down payment on a
purchase financed by the broker; futures margin is a good-faith deposit securing performance.

Typical margin is **2–10%** of contract value, which is where the leverage comes from.

## Initial and maintenance

- **Initial margin** — deposited to open a position.
- **Maintenance margin** — the level equity must not fall below. Always lower than initial.

The rule that generates the most questions:

> When equity falls **below maintenance**, the customer receives a margin call and must restore
> equity to the **full initial margin level** — not merely back up to maintenance.

Worked example. Initial $3,000, maintenance $2,200. A trader deposits $3,000 and the position
loses $900, leaving equity of $2,100. That is below maintenance, so a call is issued. The required
deposit is **$900**, restoring equity to $3,000 — the initial level. Depositing $100 to reach
maintenance is **not** sufficient.

If equity falls but remains **at or above** maintenance, there is **no call**. A loss of $700
leaving $2,300 requires nothing.

Funds **above** initial margin may be withdrawn. Equity of $3,400 against initial of $3,000 leaves
$400 available.

Margin calls must be met **promptly**, in cash. Failure permits the FCM to liquidate, and the
customer remains liable for a resulting **debit balance**.

**Hedge margins are lower than speculative margins**, because the hedger's futures position offsets
a cash position.

## Mark to market and variation margin

Every position is **marked to market daily** against the settlement price. Gains are credited and
losses debited to the account that same day. **Variation margin** is the cash that moves as a
result. This daily settlement is what keeps clearinghouse exposure to a single day's move.

## Price limits

Many contracts have a **daily price limit**: the maximum move from the previous settlement.

- **Limit up** — the price has risen the maximum permitted. Trading may occur at or below the
  limit price, but not above.
- **Limit down** — fallen the maximum. Trading at or above only.
- **Locked limit** — the market is at the limit with orders unfilled on one side, so no trading
  occurs. A trader cannot exit.

**Circuit breakers** are a related but distinct mechanism, used mainly in stock index futures. Where
a daily price limit caps the move for the session, a circuit breaker **halts trading** for a defined
period once the market falls by a set percentage, and halts it for the day at a deeper threshold.
The purpose is to interrupt a disorderly decline and let information reach participants, rather than
to bound the price.

Locked-limit markets are the concrete reason the risk disclosure statement warns that a **stop-loss
order may not limit losses**. Several contracts widen or remove limits as the contract approaches
delivery.

## Documentation

Two documents sit behind a margined account. The **margin agreement** sets out the customer's
obligation to meet calls and the firm's right to liquidate if they are not met. The **transfer of
funds agreement** authorises the firm to move money between the customer's accounts — from a
securities account to a futures account, say — to meet a call, which is what allows a call to be
satisfied without fresh funds arriving.

## Delivery

- The **short initiates** delivery; the **clearinghouse assigns** to a long, conventionally the
  **oldest long**.
- The short chooses timing within the delivery period, deliverable **grade**, and **location** —
  collectively the **seller's option**.
- A long wishing to avoid delivery must offset **before first notice day**.
- Warehouse receipts or shipping certificates transfer title on delivery.

## Options exercise and assignment

Options on futures are **American style** — exercisable any time before expiry — with some
exceptions.

Exercise produces a **futures position**, not the physical commodity:

| | Holder receives | Writer receives |
|---|---|---|
| **Call exercised** | **Long** futures at the strike | **Short** futures at the strike |
| **Put exercised** | **Short** futures at the strike | **Long** futures at the strike |

Assignment is allocated by the clearinghouse among writers, typically at random or oldest-first
depending on the clearing organisation.

**Margin on options** is asymmetric and examined directly:

- The **buyer** pays the premium in full and posts **no margin**. Maximum loss is the premium.
- The **writer** posts margin, because the writer's loss is open-ended on a call and very large on
  a put. A **covered** writer — short a call against a long futures position — has reduced margin.

## Settlement price

The **settlement price** is determined by the exchange from trading at the close, and is the basis
for marking to market, for margin calculation, for invoicing delivery, and for daily price limits
the following session. It is not simply the last trade — it is an exchange determination, and a
thin or erratic close may produce a settlement different from the final print.
