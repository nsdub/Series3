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
| **Long put** | Right to **sell** futures at strike | Short futures | Strike − premium (futures cannot fall below zero) | Premium |
| **Short call** | **Obligation** to sell if assigned | Short futures | Premium | **Unlimited** |
| **Short put** | **Obligation** to buy if assigned | Long futures | Premium | Strike − premium |

The buyer pays the premium and posts **no margin**. The writer receives the premium and **posts
margin**, because the obligation is open-ended.

**Grantor** and **writer** both mean the seller of the option. **Holder** and **buyer** both mean
the owner. **Exercise price** and **strike price** are the same number.

## Premium structure

**Premium = intrinsic value + time value.**

**Intrinsic value** is the amount by which the option is in the money, and can never be negative:

- Call intrinsic = **futures price − strike**, floored at zero
- Put intrinsic = **strike − futures price**, floored at zero

**Time value** is everything else. It decays to zero at expiry, so at expiry premium equals
intrinsic value exactly. Decay is **not linear** — it accelerates as expiry approaches. An option
is a **wasting asset** for that reason.

Premiums are quoted in the **same units as the futures**, so the dollar value uses the same
multiplier. A corn option quoted at 12 cents is 12 × $50 = **$600**; a crude option at $1.35 is
$1.35 × 1,000 = **$1,350**; a T-Bond option at 1-16 is 1 16/64 points (Treasury options tick in
64ths) = $1,250.

> [!TESTED] Splitting a premium into intrinsic and time value
> December corn is $4.62. A $4.50 call trades at $0.20. Intrinsic is $4.62 − $4.50 = $0.12; time
> value is the rest, $0.08. A $4.80 call at $0.05 has **zero** intrinsic and $0.05 of time value.
> A $4.80 put at $0.24 has intrinsic $0.18 and time value $0.06. Questions give three numbers and
> ask for the fourth; the arithmetic is the whole question.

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

## Three ways out of an option

1. **Offset** — sell what you bought, or buy back what you wrote, in the same series. This is how
   most option positions close, and it is the only way to recover remaining time value.
2. **Exercise** — the holder converts to a futures position at the strike. Rational only when the
   option is in the money, and even then offsetting usually pays more because exercise forfeits
   time value.
3. **Expire** — an out-of-the-money option lapses worthless. The buyer loses the premium; the
   writer keeps it.

The writer has no choice in the matter: a writer is **assigned** if the holder exercises, and can
only avoid assignment by offsetting first.

## Exercise and expiry

Options on futures are generally **American style**, exercisable any time before expiry. A few
cash-settled index and rate options are **European style**, exercisable only at expiry. Exercise
produces a futures position at the strike, marked to market from that point.

**Exercise by exception** (automatic exercise) means an option in the money at expiry is exercised
without instruction. A holder who does **not** want the resulting futures position must file
instructions not to exercise. Options that expire in the money and are not offset therefore become
futures positions, with margin obligations, on the next business day.

## Two terms the outline names by themselves

**Grantor** is simply another word for the **writer** of an option — the party who sells it, takes
the premium, and carries the obligation. The exam uses the two interchangeably, so a question about
a grantor's risk is a question about a writer's risk.

**Conversion** is the arbitrage that keeps put and call prices consistent with the futures price:
buy the futures, buy a put and sell a call at the same strike and expiry. The three legs combine
into a position with no market exposure, so any mispricing between them is a riskless profit and is
arbitraged away. A **reverse conversion** is the same trade inverted: sell futures, sell a put,
buy a call.

## Class, series, serial and standard

An option **class** is all options of one type on one underlying — all corn calls. A **series** is
one class at one strike and one expiry — the December $4.50 corn calls.

**Standard options** expire against the corresponding futures month. **Serial options** expire in
months without a listed futures contract, and exercise into the **next listed** futures month. A
February corn option is a serial option that exercises into March corn futures.

## Traps

- An option's underlying is the **futures contract**. Exercising a corn call does not deliver corn;
  it delivers a long corn futures position.
- The **writer** of a call has **unlimited** risk. The writer of a put has large but bounded risk,
  since the futures price cannot go below zero.
- Time value is largest **at the money**, not deep in the money. A deep in-the-money option is
  nearly all intrinsic value.
- A buyer's maximum loss is the premium **regardless** of how far the market moves, which is why
  buyers post no margin.

> [!GOTCHA] The buyer never gets a margin call; the writer always can
> An option buyer pays the premium in full and can never be asked for more, whatever the market
> does. A writer collected a premium and carries an open-ended obligation, so the writer posts
> margin and is marked to market. A question describing "an option position that received a
> margin call" is describing a **short** option.
