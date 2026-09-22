---
slug: options-strategies
title: Options — Hedging, Speculating & Spreading
part: market
topics: [mk.options]
---

# Options — Hedging, Speculating & Spreading

## Hedging with options

The essential advantage over a futures hedge: an option hedge sets a **floor or ceiling** while
leaving the favourable direction open. The cost of that asymmetry is the **premium**.

| Exposure | Futures hedge | Option hedge |
|---|---|---|
| Owns commodity, fears decline | **Sell** futures | **Buy a put** — sets a floor |
| Will buy later, fears rise | **Buy** futures | **Buy a call** — sets a ceiling |

A farmer who sells futures at $4.50 receives about $4.50 whether corn goes to $3.50 or $6.00. A
farmer who buys a $4.50 put for $0.20 receives a floor of about $4.30 net, but keeps the upside
above $4.70. The exam tests that trade-off directly.

**Writing a covered call** against a cash position generates premium income and provides **limited**
downside protection — only to the extent of the premium received. It caps the upside at the strike.
It is not a hedge in the protective sense, and describing it as one is a common wrong answer.

## Break-even at expiry

> **Long call break-even = strike + premium**
> **Long put break-even = strike − premium**

The same figures apply to the writer, since the positions are mirror images.

**Example.** Buy a December corn $4.50 call for $0.18. Break-even is **$4.68**. At $4.80 the option
is worth $0.30 intrinsic, so profit is $0.12 per bushel = **$600**. At $4.40 the option expires
worthless and the loss is the premium, $0.18 × 5,000 = **$900**.

**Example.** Write a $4.50 put for $0.22. Maximum gain is the premium, $1,100. Break-even is
**$4.28**. At $4.00, the put is worth $0.50 intrinsic, so the writer loses $0.28 per bushel =
**$1,400**.

## Option spreads

**Vertical (price) spread** — same expiry, **different strikes**.

- **Bull call spread**: buy the lower strike, sell the higher. **Debit**. Maximum profit = strike
  difference − net debit. Maximum loss = net debit.
- **Bear put spread**: buy the higher strike, sell the lower. **Debit**.
- **Bear call spread**: sell the lower strike, buy the higher. **Credit**. Maximum profit = net
  credit. Maximum loss = strike difference − net credit.
- **Bull put spread**: sell the higher strike, buy the lower. **Credit**.

The general rule that removes the need to memorise all four: **a debit spread profits when the
market moves toward the long option's strike**, and the maximum profit is the strike difference
less the debit. A credit spread profits from the market **not** moving, and the maximum profit is
the credit received.

**Horizontal (calendar) spread** — same strike, different expiries. Sells near-term time decay and
buys longer-dated.

**Diagonal spread** — different strike **and** different expiry.

## Volatility strategies

**Long straddle** — buy a call and a put at the **same strike**, same expiry. Profits from a large
move in **either** direction. Break-evens are **strike ± total premium**. Maximum loss is the total
premium, at the strike.

**Long strangle** — same idea with **different strikes**, typically both out of the money. Cheaper,
requiring a larger move. Break-evens are **call strike + total premium** and **put strike − total
premium**.

**Short straddle / strangle** — the opposite, profiting when the market stays still. Risk is
**unlimited** on the upside.

**Example.** Buy a $4.50 straddle for a $0.15 call and a $0.13 put, total $0.28. Break-evens are
**$4.78** and **$4.22**. At $4.95 the call is worth $0.45 and the put nothing, so profit is $0.17
per bushel = **$850**.

## Arbitrage spreads

An **arbitrage spread** exploits a price relationship that must hold, rather than taking a view.
The conversion above is one. Others include trading an option against its synthetic equivalent, or
the same contract across two exchanges where the prices have diverged beyond transaction costs.
The defining feature is that the profit does not depend on the market's direction — only on the
relationship returning to where arbitrage forces it.

## Synthetic positions

- **Synthetic long futures** = long call + short put, same strike and expiry
- **Synthetic short futures** = long put + short call
- **Synthetic long call** = long futures + long put
- **Synthetic long put** = short futures + long call

The last two describe the protective hedges above: a hedged producer holding cash grain and a put
has, in payoff terms, a **call**.

## Delta hedging

A position's delta approximates its futures-equivalent exposure. Three long calls at delta 0.40
carry roughly the exposure of 1.2 long futures. Neutralising that requires selling about 1 futures
contract. Delta changes as the market moves, so a delta hedge requires rebalancing.
