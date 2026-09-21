---
slug: spreads
title: Spreading
part: market
topics: [mk.spreads]
---

# Spreading

A **spread** is the simultaneous purchase of one futures contract and sale of another related
contract. The spreader trades the **difference** between the two, not the absolute level.

Margins are lower than for outright positions, because the two legs partly offset. They are not
riskless, and the risk disclosure statement says explicitly that **spread positions are not
necessarily less risky** than outright positions.

## Types

**Intramarket / calendar / time spread.** Same commodity, same exchange, **different months**. Buy
July corn, sell December corn.

**Intermarket spread.** Same commodity, **different exchanges**. Buy Chicago wheat, sell Kansas
City wheat.

**Intercommodity spread.** **Different but related** commodities, same month. Buy corn, sell wheat.

**Processing spreads**, which have names the exam expects:

- **Crush spread** — soybeans versus soybean meal and soybean oil. The processor's margin. Buy
  beans, sell products.
- **Reverse crush** — the opposite.
- **Crack spread** — crude oil versus refined products, petrol and heating oil. The refiner's
  margin.
- **Spark spread** — natural gas versus electricity. The generator's margin.

## Bull and bear spreads

In a **normal (carrying-charge) market**, where deferred trades above nearby:

- **Bull spread** — **buy the nearby**, sell the deferred. Profits if the nearby gains on the
  deferred, which is what happens when demand for immediate supply strengthens.
- **Bear spread** — **sell the nearby**, buy the deferred.

The underlying logic: the deferred premium cannot exceed **full carry**, because arbitrage caps
it. The nearby, however, can rise without limit if immediate supply is scarce. So the spread is
asymmetric — limited room in one direction, open-ended in the other.

## Reading a spread

Quote the spread as the **difference**, and track whether it **widens** or **narrows**.

July corn $4.40, December corn $4.60. The spread is **20 cents, December over**. A trader who buys
July and sells December is a **bull spreader** and wants that 20 cents to **narrow**.

If it moves to 12 cents December over, the spread narrowed by 8 cents. On a 5,000-bushel contract
that is $0.08 × 5,000 = **$400 profit**.

Compute it leg by leg to check. Suppose July rose to $4.48 and December to $4.56:

| Leg | Entry | Exit | Result |
|---|---|---|---|
| Long July | $4.40 | $4.48 | +$0.08 |
| Short December | $4.60 | $4.56 | +$0.04 |

Net +$0.12 per bushel? No — recompute the spread: $4.56 − $4.48 = 8 cents, from 20 cents. The
spread narrowed 12 cents, and the leg-by-leg total is +$0.12 per bushel, or **$600**. The two
methods must agree; when they do not, one of the legs has the wrong sign.

## The general rule

> **A spreader profits when the long leg gains relative to the short leg.**

That single sentence resolves every spread question, in any market shape, without memorising
tables. The trader wants to own the leg that strengthens.

## Inverted markets

In an inverted market the nearby trades **above** the deferred, and the caps invert with it: there
is no arbitrage bound on how far an inversion can extend, because you cannot store the commodity
backwards in time. Apply the general rule rather than the normal-market bull/bear convention.

## Legging risk

Entering the two legs separately exposes the trader to **legging risk** — the market moving between
the two executions. A **spread order** specifies the price difference and executes both legs
together, which is why spreads are entered as spread orders rather than as two outright orders.
