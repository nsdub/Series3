---
slug: hedging-theory
title: Hedging Theory
part: market
topics: [mk.hedge-theory]
---

# Hedging Theory

## The principle

A hedger holds, or will hold, a **cash-market position**, and takes an **opposite** futures
position so that a loss on one is offset by a gain on the other. The hedge converts **price risk**
into **basis risk** — a smaller, more predictable exposure. It does not eliminate risk entirely,
and the exam expects that qualification.

A hedge is not a profit centre. Its purpose is to **lock in a price**, accepting that a favourable
move will also be given up.

## The two hedges

**Short hedge (selling hedge).** Used by someone who **owns** the commodity or will own it, and
fears a **price decline**. They **sell** futures.

Who: farmers with a growing crop, elevators holding inventory, miners, oil producers, a portfolio
manager holding equities, a bond dealer holding inventory.

**Long hedge (buying hedge).** Used by someone who will **buy** the commodity later and fears a
**price rise**. They **buy** futures.

Who: food processors, refiners buying crude, a manufacturer buying copper, an exporter with a
forward sale commitment, a manager expecting cash to invest, an importer who will pay in a
foreign currency.

The mnemonic that works: hedge the **position you do not yet have**. If you will sell later, sell
futures. If you will buy later, buy futures.

> [!TESTED] Which hedge, from a one-line description
> Every hedging question begins by identifying the hedger. Owns it or will produce it, fears a
> fall: **short hedge, sell futures**. Needs it later, fears a rise: **long hedge, buy futures**.
> The exporter who has *already sold* forward at a fixed price needs to buy the goods, so is a
> **long** hedger. The manager who will *receive* cash to invest fears rates falling (prices
> rising) and is a **long** hedger. Read for what the hedger still has to do.

## A worked short hedge

In June, a farmer expects 5,000 bushels of corn at harvest. December corn is $4.50. The farmer
**sells** one December contract.

By October, cash corn is $4.00 and December futures $4.10.

| | Cash | Futures |
|---|---|---|
| June | (no sale) $4.50 expected | Sold at $4.50 |
| October | Sells at $4.00 | Buys back at $4.10 |
| Result | — | **+$0.40** gain |

Effective price: $4.00 + $0.40 = **$4.40**. The hedge captured $4.40 rather than $4.00. It did not
capture the full $4.50 because the basis moved — that residual is basis risk.

A **perfect hedge** — one where the futures gain exactly equals the cash loss — occurs only when
the basis is unchanged between placing and lifting the hedge. Then the net price equals the
initial futures price **plus the beginning basis**, which is the cash price that prevailed when
the hedge went on.

## What a hedge gives up

Had corn risen to $5.00, the farmer would have sold cash at $5.00 and lost roughly $0.50 on
futures, netting about $4.50 again. **The hedge works in both directions.** A hedger who wants
downside protection while keeping upside should buy a **put**, not sell futures — that is the
distinction between a futures hedge and an option hedge, and it is examined often.

## The hedger still gets margin calls

The offsetting cash gain does not arrive in the futures account. When corn rises against a short
hedge, the farmer's futures losses are debited daily and margin calls must be met in cash, while
the gain on the crop is unrealised until harvest. That **cash-flow risk** is real, and it is the
reason hedgers keep a liquidity reserve and the reason a hedge account carries lower but not zero
margin.

## Anticipatory hedging

An **anticipatory hedge** covers an exposure that does not yet exist — a farmer hedging an unplanted crop, a processor
hedging an order not yet won. Legitimate and treated as bona fide hedging for position-limit
purposes, provided the anticipated cash position is genuine and reasonably sized.

## Cross hedging

Hedging a cash commodity with a futures contract on a **different but correlated** commodity — jet
fuel hedged with heating oil, a corporate bond portfolio hedged with Treasury futures. Cross
hedging adds correlation risk on top of basis risk, and the **hedge ratio** must account for the
relationship between the two.

## Rolling a hedge

When the exposure runs past the nearest liquid contract, the hedger uses the nearby and, before
first notice day, offsets it and re-establishes the position in the next month. Each roll
crystallises the spread between the two months, so a rolled hedge carries **spread risk** on top
of basis risk.

## Regulatory consequences

- **Bona fide hedgers may exceed speculative position limits.** The position offsets a real cash
  exposure.
- **Hedge margins are lower** than speculative margins.
- Accounts must be **designated** hedge or speculative at opening, and a hedge account is opened
  on the customer's written representation that the trading will be bona fide hedging.
- A trader claiming hedge treatment must be able to **demonstrate the cash position**. Claiming
  hedge status without one is a serious violation.

## Selective and over-hedging

**Selective hedging** — hedging only part of the exposure, or lifting the hedge on a market view —
reintroduces speculation. **Over-hedging** — a futures position larger than the cash position —
is speculation on the excess and is not entitled to hedge treatment on it.

> [!GOTCHA] A hedger who "loses" on futures has not been harmed
> A short hedger whose futures leg loses $0.50 sold the crop for $0.50 more. Questions describe
> the futures loss in isolation and offer "the hedge failed" as an option. It did not; it did
> exactly what it was placed to do. The only way a hedge underperforms its expectation is an
> adverse **basis** move, and the only way it loses money outright is if it was bigger than the
> cash position.
