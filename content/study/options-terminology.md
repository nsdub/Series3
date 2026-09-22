---
slug: options-terminology
title: Options Terminology
part: market
topics: [mk.opt-terms]
---

# Options Terminology

Options on futures. The underlying is a **futures contract**, not the physical commodity, and
exercise delivers a futures position.

## The four positions

| | Right / obligation | On exercise gets | Max gain | Max loss |
|---|---|---|---|---|
| **Long call** | Right to **buy** futures at strike | Long futures | Unlimited | Premium |
| **Long put** | Right to **sell** futures at strike | Short futures | Strike − 0, less premium | Premium |
| **Short call** | **Obligation** to sell if assigned | Short futures | Premium | **Unlimited** |
| **Short put** | **Obligation** to buy if assigned | Long futures | Premium | Strike, less premium |

The buyer pays the premium and posts **no margin**. The writer receives the premium and **posts
margin**, because the obligation is open-ended.

## Premium structure

**Premium = intrinsic value + time value.**

**Intrinsic value** is the amount by which the option is in the money, and can never be negative:

- Call intrinsic = **futures price − strike**, floored at zero
- Put intrinsic = **strike − futures price**, floored at zero

**Time value** is everything else. It decays to zero at expiry, so at expiry premium equals
intrinsic value exactly. Decay is **not linear** — it accelerates as expiry approaches.

## Moneyness

| | Call | Put |
|---|---|---|
| **In the money** | Futures **above** strike | Futures **below** strike |
| **At the money** | Futures = strike | Futures = strike |
| **Out of the money** | Futures **below** strike | Futures **above** strike |

Calls and puts are mirror images. An out-of-the-money option has **zero intrinsic value** and its
entire premium is time value.

## What moves a premium

| Input rises | Call premium | Put premium |
|---|---|---|
| Underlying futures price | **Up** | **Down** |
| Strike price | Down | **Up** |
| Time to expiry | **Up** | **Up** |
| Volatility | **Up** | **Up** |

Volatility and time raise **both**, because both increase the chance of finishing in the money and
neither increases the downside — the buyer's loss is capped at the premium either way.

## Greeks at Series 3 depth

- **Delta** — change in premium per one-unit change in the futures price. Calls run 0 to +1, puts
  0 to −1. Deep in the money approaches 1 in absolute value; deep out of the money approaches 0;
  at the money is roughly 0.5. Delta also approximates the probability of finishing in the money.
- **Theta** — time decay, working against the buyer and for the writer.
- **Vega** — sensitivity to volatility. Long options are long volatility.
- **Gamma** — the rate at which delta changes.

## Exercise and expiry

Options on futures are generally **American style**, exercisable any time before expiry. Exercise
produces a futures position at the strike, marked to market from that point.

**Exercise by exception** (automatic exercise) means an option in the money by more than a
threshold at expiry is exercised without instruction. A holder who does **not** want the resulting
futures position must file instructions not to exercise.

## Two terms the outline names by themselves

**Grantor** is simply another word for the **writer** of an option — the party who sells it, takes
the premium, and carries the obligation. The exam uses the two interchangeably, so a question about
a grantor's risk is a question about a writer's risk.

**Conversion** is the arbitrage that keeps put and call prices consistent with the futures price:
buy the futures, buy a put and sell a call at the same strike and expiry. The three legs combine
into a position with no market exposure, so any mispricing between them is a riskless profit and is
arbitraged away. A **reverse conversion** is the same trade inverted.

## Serial and standard options

**Standard** options expire against the corresponding futures month. **Serial** options expire in
months without a listed futures contract, and exercise into the **next listed** futures month.

## Traps

- An option's underlying is the **futures contract**. Exercising a corn call does not deliver corn;
  it delivers a long corn futures position.
- The **writer** of a call has **unlimited** risk. The writer of a put has large but bounded risk,
  since the futures price cannot go below zero.
- Time value is largest **at the money**, not deep in the money. A deep in-the-money option is
  nearly all intrinsic value.
- A buyer's maximum loss is the premium **regardless** of how far the market moves, which is why
  buyers post no margin.
