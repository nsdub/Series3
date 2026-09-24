---
slug: orders-and-accounts
title: Order Types & Price Analysis
part: market
topics: [mk.orders]
---

# Order Types & Price Analysis

## The order types

**Market order.** Executed immediately at the best available price. The exam's phrasing is that
it guarantees **execution**, never **price**. The one exception is a **locked-limit** market: with
the price at the daily limit and nobody on the other side, nothing trades, and a market order waits
like any other.

**Limit order.** Executed at the specified price **or better**. Guarantees **price**, never
execution.

- A **buy limit** is placed **below** the market — you will pay no more than the limit.
- A **sell limit** is placed **above** the market — you will receive no less than the limit.

A limit order may go unfilled even when the market **touches** the limit price: others ahead in
the queue may absorb all the volume at that price. Only a trade **through** the limit guarantees
a fill.

**Stop order.** Dormant until the market trades at or through the stop price, then becomes a
**market order**.

- A **buy stop** is placed **above** the market.
- A **sell stop** is placed **below** the market.

Uses: a sell stop protects a long position; a buy stop protects a short. A buy stop above the
market also enters a long position on an upside breakout, and a sell stop below enters a short on
a downside break.

Because a triggered stop becomes a market order, **the fill may be far from the stop price** in a
fast or gapping market, and in a locked-limit market there may be no fill at all. A stop-loss
order therefore cannot guarantee to limit a loss, and the risk disclosure statement's warning
that a position may be impossible to liquidate at a limit move is the same point.

**Stop-limit order.** Triggers like a stop, then becomes a **limit** order rather than a market
order. Protects against a bad fill, at the cost of possibly getting **no fill**. The stop price
and the limit price may differ: "sell 1 December corn 4.40 stop, 4.38 limit" is elected at 4.40
and will not sell below 4.38.

**Market-if-touched (MIT).** The mirror image of a stop. Becomes a market order when the price is
touched, but is placed on the opposite side:

- A **buy MIT** is placed **below** the market.
- A **sell MIT** is placed **above** the market.

MIT is used to enter at a better price; stop is used to protect or to chase a breakout.

> [!TESTED] The four placements
> **Buy stop above**, **sell stop below**, **buy MIT below**, **sell MIT above**. Buy limit
> below, sell limit above. Getting these straight is worth more marks than any other single fact
> in this section. The test: a stop is on the side where the market is moving *against* you; an
> MIT or a limit is on the side where it is moving *for* you.

| Order | Placed | Becomes | Guarantees |
|---|---|---|---|
| Buy limit | Below market | — | Price |
| Sell limit | Above market | — | Price |
| Buy stop | Above market | Market order | Execution once elected |
| Sell stop | Below market | Market order | Execution once elected |
| Buy MIT | Below market | Market order | Execution once touched |
| Sell MIT | Above market | Market order | Execution once touched |
| Stop-limit | Like a stop | Limit order | Price, once elected |

**Orders on electronic markets.** Most futures now trade on electronic order books rather than a
floor. The order types are the same, but two differences are examined: a stop on an electronic
market is held by the exchange's matching engine rather than by a floor broker, so it is elected
automatically the moment the trigger trades; and orders are matched by strict price-time priority
on most contracts, so a cancel-replace that changes the price or increases the quantity loses the
queue position the original order had earned.

**Duration and qualifiers.**

- **Day order** — expires at the end of the session. This is the **default**.
- **GTC / open order** — good until cancelled or filled. Most exchanges and FCMs also cancel open
  orders at contract expiry, and the customer should confirm which remain.
- **Fill or Kill (FOK)** — fill immediately and completely, or cancel.
- **Immediate or Cancel (IOC)** — fill whatever can be filled immediately, cancel the rest.
- **All or None (AON)** — the entire quantity or nothing, but may wait.
- **One Cancels the Other (OCO)** — two orders linked; executing one cancels the other. A
  profit-taking limit and a protective stop on the same position are the classic pair.
- **Market on Close (MOC)** — executed during the closing period.
- **Market on Open (MOO)** — executed during the opening.
- **Stop close only** — a stop that can be elected only by the closing range, so an intraday spike
  does not trigger it.
- **Not held / discretionary** — the broker may use judgement on time and price; a form of limited
  discretion that lasts for the day.
- **Spread order** — buy one month and sell another simultaneously, at a specified **price
  difference** rather than at absolute prices.
- **Cancel / Replace** — modifies an existing order; the original loses its place in the queue.
- **Straight cancel** — withdraws the order; the customer must confirm it was not already filled.

> [!GOTCHA] A stop is not a guarantee, and a limit is not a guarantee either
> A stop guarantees that the order **becomes** a market order; it says nothing about the fill
> price, and in a locked-limit market there is no fill. A limit guarantees the price **if** it
> fills; it may never fill. A market order is the one built to fill, and it guarantees nothing
> about price; even it cannot fill in a locked-limit market. Questions that say an order
> "guarantees" something are testing which of the two guarantees it carries, and "a market order
> guarantees execution, not price" is the answer they expect.

## Technical analysis

Technical analysis studies **price and volume**, on the premise that all known information is
already reflected in price.

- **Support** — a price area where buying has historically emerged. **Resistance** — where selling
  has. Broken resistance conventionally becomes support, and vice versa.
- **Congestion area** — a band in which price has moved sideways for an extended period, with no
  clear trend. The edges of a congestion area act as support and resistance, and a decisive break
  out of one is read as the start of a move.
- **Trendline** — drawn under successive lows in an uptrend, above successive highs in a downtrend.
- **Head and shoulders** — three peaks, the middle highest, with a **neckline**. A break below the
  neckline is read as a reversal signal. Inverted for bottoms.
- **Double top / double bottom** — two failures at the same level.
- **Moving averages** — trend-following and lagging by construction. A short average crossing above
  a long average is a conventional buy signal.
- **Gaps** — a session's range entirely away from the previous session's.
- **Chart types** — bar (open, high, low, close), point-and-figure (which ignores time entirely
  and plots only price reversals), candlestick.

Volume and open interest confirm: rising price with rising volume **and** rising open interest is
the strongest bullish confirmation, since it implies new money entering rather than shorts covering.

| Price | Open interest | Reading |
|---|---|---|
| Rising | Rising | New longs entering; **strong** uptrend |
| Rising | Falling | Short covering; **weak** uptrend |
| Falling | Rising | New shorts entering; **strong** downtrend |
| Falling | Falling | Longs liquidating; **weak** downtrend |

## Fundamental analysis

Fundamental analysis studies **supply and demand**.

- **Crop year** — the marketing year for an agricultural commodity, running from one harvest to the
  next rather than from January. Old-crop and new-crop contract months are separated by that
  boundary, and comparing prices across it compares two different supply situations.
- **Supply and demand elasticity** — how much quantity responds to a price change. Demand for a
  staple food is **inelastic**: a large price rise reduces consumption only slightly, so a small
  supply shock produces a large price move. That inelasticity is why agricultural futures are
  volatile relative to the size of the supply change behind them.
- **US agricultural policy** — support programmes, acreage decisions, export policy and reserve
  releases all shift supply, and a policy announcement can move a market more than a weather event.
- **Carryover / ending stocks** — quantity remaining at the end of a marketing year. Large
  carryover is bearish.
- **Stocks-to-use ratio** — inventory relative to consumption. Low ratios imply price sensitivity
  to any supply disruption.
- **Seasonals** — harvest lows and pre-harvest highs in grains; the analogous cycles in livestock
  and heating fuels.
- USDA reports — **Prospective Plantings**, **Acreage**, **Crop Production**, **WASDE**, **Grain
  Stocks**, **Cattle on Feed** — move agricultural markets on release.
- Energy: **EIA** weekly inventories. Metals: mine supply, industrial demand, inventories.
- Financials: central bank policy, inflation data, employment. **Prices and yields move opposite**,
  so an expectation of rising rates is bearish for interest-rate futures.

## Interest rate analysis

The **yield curve** plots yield against maturity.

- **Positive (normal)** — long rates above short rates. The usual shape: lenders demand more to
  commit for longer.
- **Inverted** — short rates above long rates. Typically follows a central bank tightening
  short-term rates, and is conventionally read as a signal of expected slowing.
- **Flat** — little difference across maturities, often a transition between the other two.

Two policy levers move it. **Monetary policy** — a central bank raising or lowering short-term
rates — acts most directly on the short end, which is what flattens or inverts a curve. **Tax
policy** changes after-tax returns and so alters demand for particular instruments; the municipal
market is the clearest case, since the tax exemption is most of the reason to hold it.

Remember throughout that **prices and yields move opposite**, so an expectation of rising rates is
an expectation of falling interest-rate futures prices.

Neither discipline is presented as correct on the exam. Expect questions that ask which discipline
a described activity belongs to: anything about charts, patterns, volume or open interest is
technical; anything about weather, stocks, policy, or rates is fundamental.
