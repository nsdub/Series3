---
slug: speculative-theory
title: Speculative Theory
part: market
topics: [mk.spec-theory]
---

# Speculative Theory

## The economic role

Speculators are the counterparty to hedgers. If every participant were a hedger wanting to sell,
there would be no buyer. Speculators **assume price risk** that hedgers wish to shed, and are
compensated by expected return.

Their presence produces, and the exam expects these by name:

- **Liquidity** — tighter bid-ask spreads and the ability to transact size
- **Price discovery** — more participants acting on more information
- **Risk transfer capacity** — without it, hedging is impossible at scale

This is why regulation **limits** speculation rather than prohibiting it. Speculative position
limits cap concentration; they do not treat speculation as illegitimate.

Hedgers also trade with each other — a farmer's short hedge can be the other side of a
processor's long hedge — but the two sides rarely match in size or timing, and speculators fill
the gap. A speculator can take either side with equal ease, because there is nothing to borrow
and no cash position to have first.

> [!TESTED] What speculators contribute
> A question asking why speculators are necessary, or what they add, wants **liquidity** and
> **risk assumption** (they take the risk hedgers shed). They do not stabilise prices, guarantee
> hedgers a counterparty at a fixed price, or reduce volatility. "Speculation is harmful and
> should be prohibited" is always a wrong option.

## Speculative styles

- **Scalper** — buys and sells continuously for the minimum fluctuation, holding for seconds or
  minutes, trading large volume. Supplies the bulk of intraday liquidity and earns the spread
  rather than a directional move.
- **Day trader** — opens and closes within the session, carrying no overnight risk and therefore
  no exposure to overnight gaps or limit moves.
- **Position trader** — holds for days to months on a fundamental or technical view. Accepts gap
  risk.
- **Spreader** — trades the **relationship** between two contracts rather than outright direction.
  Lower margin, lower risk, lower return.

## Leverage

Margin of 2–10% of contract value means a 1% move in the underlying produces a 10–50% move in
equity. Leverage is symmetric: it magnifies losses identically.

The consequences the exam tests:

- Losses can **exceed the initial deposit**. The customer is liable for a debit balance.
- Margin calls can force liquidation at the worst possible moment.
- **Stop orders may not limit losses** in a gapping or limit-locked market.

> [!GOTCHA] Losses are not capped at the deposit
> Because margin is a performance bond and not the price of anything, a speculator's loss is
> bounded only by how far the market moves. A long corn position bought at $4.50 with $1,500 of
> margin loses $2,500 if corn falls 50 cents, and the trader owes the extra $1,000. Options
> **buyers** are the only futures participants whose loss is capped at what they paid.

## Risk management for speculators

- **Stop-loss orders**, with the caveat above
- **Position sizing** relative to account equity — one common rule of thumb is never to commit
  more than a fraction of equity to margin on any one position
- **Diversification** across uncorrelated markets
- **Risk/reward assessment** before entry
- **Spreading** instead of outright positions where a relationship view is held
- **Options** in place of futures when the trader wants a defined maximum loss

## Speculator versus gambler

A distinction the exam draws explicitly. A speculator assumes a **pre-existing** economic risk that
exists whether or not they trade, and transfers it from someone who does not want it. A gambler
creates a risk that did not previously exist. Futures speculation therefore serves an economic
function that a wager does not.

## Market bias and sentiment

- **Bullish** — expecting higher prices. **Bearish** — expecting lower.
- The **Commitments of Traders** report separates reportable positions into commercial (hedging)
  and non-commercial (speculative), and is read as a sentiment gauge. Its regulatory purpose,
  though, is **market surveillance**.
- **Open interest** confirms trend: rising price on rising open interest implies new money entering;
  rising price on falling open interest implies short covering, which is a weaker signal because
  the buying is finite.
- **Contrary opinion** — when nearly everyone is bullish, there is nobody left to buy; extreme
  consensus is read as a reversal warning rather than a confirmation.
