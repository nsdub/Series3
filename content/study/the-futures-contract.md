---
slug: the-futures-contract
title: The Futures Contract & Specifications
part: market
topics: [mk.contract]
---

# The Futures Contract & Specifications

A futures contract is a **standardised, legally binding agreement** to buy or sell a specified
quantity and grade of a commodity at a price determined now, with delivery at a specified future
time and place.

Everything except **price** is written by the exchange.

## What the exchange specifies

- **Contract size** — 5,000 bushels, 1,000 barrels, 100 troy ounces
- **Grade / quality** — deliverable grades, with premiums and discounts for substitutes
- **Delivery months** — which months trade
- **Delivery points** — approved warehouses, elevators, vaults, pipelines
- **Minimum price fluctuation (tick)** and its dollar value
- **Daily price limits**, where they apply
- **Last trading day**, **first notice day**, **delivery period**
- **Position limits**

## Basis grade, premiums and discounts

The exchange names one **basis grade** — the standard deliverable quality against which the contract
is priced. Other grades may usually be delivered at a **premium** or **discount** set by the
exchange rather than negotiated. A grade better than the basis grade earns a premium; a lesser
acceptable grade is delivered at a discount.

Because the short chooses which acceptable grade to deliver, the market prices toward the
**cheapest to deliver**, which is why the nearby tends to trade below the value of the best
deliverable grade.

## Clearing and non-clearing members

A **clearing member** is a member of the clearing organisation and deals with it directly, posting
margin and settling variation each day. A **non-clearing member** may trade but must clear through
a clearing member, which carries its positions and stands behind them to the clearinghouse. The
distinction is why a customer's chain runs customer to FCM to clearing member to clearinghouse.

## Contract sizes and tick values worth memorising

| Contract | Size | Tick | Tick value |
|---|---|---|---|
| Corn, wheat, soybeans | 5,000 bu | 1/4 cent/bu | **$12.50** |
| Soybean meal | 100 tons | $0.10/ton | $10.00 |
| Soybean oil | 60,000 lb | $0.0001/lb | $6.00 |
| Live cattle | 40,000 lb | $0.00025/lb | $10.00 |
| Lean hogs | 40,000 lb | $0.00025/lb | $10.00 |
| Crude oil | 1,000 bbl | $0.01/bbl | **$10.00** |
| Gold | 100 oz | $0.10/oz | $10.00 |
| Silver | 5,000 oz | $0.005/oz | $25.00 |
| Copper | 25,000 lb | $0.0005/lb | $12.50 |
| T-Bond | $100,000 face | 1/32 point | **$31.25** |
| 10-yr T-Note | $100,000 face | 1/2 of 1/32 | $15.625 |
| Eurodollar | $1,000,000 | 0.005 (½ bp) | $12.50 (1 bp = **$25**) |
| Euro FX | €125,000 | $0.00005 | $6.25 |
| Japanese yen | ¥12,500,000 | $0.0000005 | $6.25 |
| E-mini S&P 500 | $50 × index | 0.25 index pt | $12.50 |

The general method matters more than the table: **tick value = contract size × tick size**. A
question giving an unfamiliar contract expects you to multiply, not to recall.

## Grain price quotation

Grains are quoted in **cents and eighths** of a cent per bushel in older convention, and in cents
and quarters in current practice. A quote of `458'4` on a 5,000-bushel contract means 458½ cents,
so the contract is worth 5,000 × $4.585 = **$22,925**. A move from 458'4 to 460'0 is 6 ticks of a
quarter-cent, or 6 × $12.50 = **$75**.

## Treasury quotation

T-Bonds and T-Notes are quoted in **points and 32nds** of a $100,000 face amount. A quote of
`118-16` means 118 and 16/32 percent of par, so 1.18500 × $100,000 = **$118,500**. One full point
is $1,000; one 32nd is **$31.25**.

Note the inverse relationship: **prices and yields move opposite**. A trader expecting rates to
rise sells interest-rate futures.

## Delivery mechanics

Most positions are **offset** rather than delivered — under 2% of contracts go to delivery. When
delivery does occur:

- The **short initiates** delivery by issuing a **notice of intention to deliver**. The short
  chooses when within the delivery period, which grade, and which approved location.
- The clearinghouse **assigns** the notice to a long, conventionally the **oldest outstanding
  long** position.
- **First notice day** is the first day a delivery notice may be issued. A long who does not want
  delivery must be out **before first notice day**, which typically precedes last trading day.
- **Last trading day** is the final day the contract trades.

The short's control over timing, grade, and location is called the **seller's option**, and it is
why the nearby contract tends to trade at a discount to the value of the most desirable deliverable
grade.

An **exchange for physical**, or **EFP**, is the main exception to competitive execution. Two
parties holding opposite cash and futures positions agree privately to swap them: one delivers the
cash commodity and takes over the other's futures position. It is permitted because each side has a
genuine cash position, and it is reported to the exchange rather than matched on the order book.
EFPs are also called **ex-pit** transactions for that reason.

**Cash-settled** contracts — stock indices, Eurodollars, feeder cattle — have no delivery. The
final settlement is a cash payment against a reference index, and there is no first notice day.
