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
July corn, sell December corn. An **old-crop / new-crop** spread is a calendar spread across the
crop-year boundary — July versus December corn — and it trades two supply situations rather than
one.

**Intermarket spread.** Same commodity, **different exchanges**. Buy Chicago wheat, sell Kansas
City wheat.

**Intercommodity spread.** **Different but related** commodities, same month. Buy corn, sell wheat.
In the financial markets the **NOB** (notes over bonds) spread trades the 10-year note against the
T-Bond, and a **TED**-style spread trades a Treasury against a private short rate.

**Processing spreads**, which have names the exam expects:

- **Crush spread** — soybeans versus soybean meal and soybean oil. The processor's margin. The
  processor buys beans and sells products in the cash market, so the hedge is **buy bean futures,
  sell meal and oil futures**: putting on the crush.
- **Reverse crush** — the opposite: sell beans, buy the products. It profits when the products
  gain on the beans, so a speculator uses it when the crush margin looks too narrow and is
  expected to widen.
- **Crack spread** — crude oil versus refined products, gasoline and heating oil. The refiner's
  margin: buy crude, sell products.
- **Spark spread** — natural gas versus electricity. The generator's margin.

> [!TESTED] Name the spread from its description
> Same commodity, different months: **calendar / intramarket**. Same commodity, different
> exchanges: **intermarket**. Different commodities: **intercommodity**. Beans against meal and
> oil: **crush**. Crude against products: **crack**. A question giving "Chicago wheat versus
> Kansas City wheat" is testing whether you know those are different exchanges, not different
> commodities.

## Bull and bear spreads

In a **normal (carrying-charge) market**, where deferred trades above nearby:

- **Bull spread** — **buy the nearby**, sell the deferred. Profits if the nearby gains on the
  deferred, which is what happens when demand for immediate supply strengthens. In a normal market
  that means the spread **narrows**.
- **Bear spread** — **sell the nearby**, buy the deferred. Profits if the spread **widens**.

The underlying logic: the deferred premium cannot exceed **full carry**, because arbitrage caps
it. The nearby, however, can rise without limit if immediate supply is scarce. So the spread is
asymmetric — limited room in one direction, open-ended in the other.

That asymmetry is tested as a **risk** statement. In a carrying-charge market the **bull
spread has limited risk**: the worst that can happen is the deferred going to full carry over the
nearby, and it cannot go further. The **bear spread has limited profit** for the same reason, and
unlimited risk if the nearby squeezes.

> [!GOTCHA] Bull spread means long the nearby, in any market shape
> The names describe the **legs**, not the market: a bull spread is always long nearby / short
> deferred. What changes with market shape is what the spreader is hoping the *difference* does.
> In a normal market the bull spreader wants the deferred premium to narrow; in an inverted market
> the bull spreader wants the nearby premium to widen. Both are the same event: the nearby
> gaining on the deferred.

## Reading a spread

Quote the spread as the **difference**, and track whether it **widens** or **narrows**.

July corn $4.40, December corn $4.60. The spread is **20 cents, December over**. A trader who buys
July and sells December is a **bull spreader** and wants that 20 cents to **narrow**.

**Outcome one.** The spread moves to 12 cents December over. It narrowed by 8 cents. On a
5,000-bushel contract that is $0.08 × 5,000 = **$400 profit**, before commissions.

**Outcome two, worked leg by leg.** Suppose instead July rises to $4.48 and December falls to
$4.56.

| Leg | Entry | Exit | Result |
|---|---|---|---|
| Long July | $4.40 | $4.48 | +$0.08 |
| Short December | $4.60 | $4.56 | +$0.04 |
| **Net** | | | **+$0.12** |

Check it against the spread: it went from 20 cents to $4.56 − $4.48 = 8 cents, a narrowing of 12
cents. The leg-by-leg total and the change in the spread are both 12 cents, or **$600**. The two
methods must always agree; when they do not, one leg has the wrong sign. Note that the spreader
did not need to know or care that the market as a whole rose slightly.

## The general rule

> **A spreader profits when the long leg gains relative to the short leg.**

That single sentence resolves every spread question, in any market shape, without memorising
tables. The trader wants to own the leg that strengthens.

## Inverted markets

In an inverted market the nearby trades **above** the deferred, and the caps invert with it: there
is no arbitrage bound on how far an inversion can extend, because you cannot store the commodity
backwards in time. Apply the general rule rather than the normal-market narrow/widen convention:
long the nearby profits if the nearby premium grows, short the nearby profits if it shrinks.

## Legging risk and spread orders

Entering the two legs separately exposes the trader to **legging risk** — the market moving between
the two executions. A **spread order** specifies the price difference and executes both legs
together, which is why spreads are entered as spread orders rather than as two outright orders.
The order is placed as "buy 1 July corn, sell 1 December corn, 20 cents December over, or better",
and the broker may fill either leg at any price so long as the difference is met.

Spread margin is granted only if both legs are in the **same account**. Two offsetting legs in
two accounts are two outright positions for margin purposes.
