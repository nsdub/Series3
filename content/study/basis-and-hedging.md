---
slug: basis-and-hedging
title: Basis & Hedging Calculations
part: market
topics: [mk.basis]
---

# Basis & Hedging Calculations

The single most calculation-heavy topic on the exam. Get the convention right and the rest follows.

## Definition

> **Basis = Cash price − Futures price**

Quoted as "under" when negative and "over" when positive. Cash at $3.80 against futures at $4.00
is a basis of **−$0.20**, spoken as "**20 under**". Cash at $4.15 against futures at $4.00 is
**15 over**.

Unless the question says otherwise, the futures price in the basis is the **nearby** contract, or
the contract the hedger is actually using.

## Strengthening and weakening

- **Strengthening** basis — becomes **more positive** (or less negative). −$0.30 to −$0.10 is
  strengthening. Also called **narrowing**.
- **Weakening** basis — becomes **more negative** (or less positive). −$0.10 to −$0.30 is
  weakening, or **widening**.

Work from the arithmetic, not the words. "Narrowing" and "widening" refer to the absolute gap in a
normal market and reverse in an inverted one, but "more positive" and "more negative" are always
unambiguous.

## Who benefits

> **The short hedger benefits from a strengthening basis.**
> **The long hedger benefits from a weakening basis.**

The reasoning, which is worth holding rather than memorising: the short hedger is **long cash and
short futures**. A strengthening basis means cash gained relative to futures — the leg they are
long outperformed the leg they are short. The long hedger holds the opposite pair and benefits from
the opposite move.

The trade is named accordingly. A short hedger, long cash and short futures, is **long the
basis** and wants it to rise. A long hedger, short cash (a future purchase) and long futures, is
**short the basis** and wants it to fall.

| Hedger | Position | Also called | Wants basis to |
|---|---|---|---|
| Short hedger | Long cash, short futures | Long the basis | **Strengthen** (rise) |
| Long hedger | Short cash, long futures | Short the basis | **Weaken** (fall) |

> [!GOTCHA] Strengthening is good for the seller, bad for the buyer
> The exam phrases this every way it can: "basis goes from 30 under to 10 under", "basis
> widens", "cash rallies relative to futures". Convert to a number first. A **more positive**
> basis is a **strengthening** basis, and it helps whoever is **selling** the cash commodity.
> A more negative basis helps whoever is **buying**. Do not reason from "widening sounds bad".

## The effective price formulas

For a **short hedge**:

> Net selling price = Futures price when hedge was placed + Ending basis

For a **long hedge**:

> Net purchase price = Futures price when hedge was placed + Ending basis

Both are the same formula. The hedger locks in the futures price at initiation and then receives
whatever basis prevails at the end. This is exactly why a hedge converts price risk into basis
risk: the hedger's forecast is a forecast of the **basis**, not of the price.

**Worked example, long hedge.** A processor will buy soybean meal in November. In August, December
meal futures are $330/ton and the processor **buys** futures. In November, cash meal is $342 and
December futures are $338, so the ending basis is **+$4**.

Net purchase price = $330 + $4 = **$334/ton**. Confirm the long way: the processor pays $342 cash,
and gains $338 − $330 = $8 on futures, for a net of **$334**. The two methods must always agree,
and reconciling them is the fastest way to catch an arithmetic slip under exam time pressure.

**Worked example, short hedge with a weakening basis.** In July, an elevator holds wheat and sells
December futures at $6.20 when cash is $5.90, a basis of **30 under**. In November it sells the
wheat at $5.40 with December futures at $5.85: the basis is now **45 under**, a weakening of 15
cents.

Net selling price = $6.20 + (−$0.45) = **$5.75**. Long way: cash $5.40, futures gain $6.20 − $5.85
= $0.35, net $5.75. When the hedge went on, the elevator expected $6.20 − $0.30 = $5.90; the
basis weakened by 15 cents, and the elevator received 15 cents less than expected. That 15 cents
is the whole of the hedge's shortfall — price risk of 50 cents was converted into basis risk of
15.

**Worked example, currency.** A US importer must pay €125,000 in March. In December, March euro
futures are $1.0800 and the importer **buys** one contract. In March the euro is $1.1200 cash
and the futures $1.1190. Net cost = $1.0800 + ($1.1200 − $1.1190) = **$1.0810** per euro, or
$135,125 for the payment, against $140,000 unhedged.

## Basis and market structure

- **Normal / carrying-charge market**: futures **above** cash, so basis is **negative**. The
  deferred premium reflects storage, insurance, and interest.
- **Inverted market**: futures **below** cash, so basis is **positive**. Immediate scarcity.
- **Convergence**: as delivery approaches, cash and futures converge and the basis approaches zero,
  because at delivery they are the same commodity in the same place. A residual reflects transport
  and quality differences at the delivery point.

Basis behaviour is driven by **local** supply and demand, transport costs, and storage
availability. A local glut weakens basis; local scarcity strengthens it. Because these are
seasonal and repeat, basis is **more predictable than price**, which is the whole justification
for hedging.

> [!TESTED] Convergence is the short hedger's friend in a normal market
> In a carrying-charge market the basis is negative and moves toward zero as delivery
> approaches: it **strengthens** over time. A short hedger who holds the hedge into the delivery
> month expects that strengthening, and a question asking what a short hedger in a normal market
> expects to happen to the basis wants "strengthen".

## The range of hedging examples

The outline expects the same method applied across markets, not a separate technique for each:
grains, livestock, foodstuffs, metals, energy and **lumber** on the physical side, and **T-Notes,
T-Bonds, T-Bills, three-month SOFR**, **municipals**, currencies and stock indices on the financial
side. In every case the hedger locks in the futures price and takes the ending basis.

For financial instruments the basis behaves the same way but is driven by different factors: the
relationship between **short-term and long-term rates** takes the place of transport and storage,
so a hedge of a long-dated bond with a short-dated contract carries curve risk in place of
location risk.

**Worked example, interest rates.** A corporate treasurer will issue $10,000,000 of bonds in
three months and fears rates rising. Rising rates mean falling bond prices, so the treasurer
**sells** 100 T-Bond futures at 118-00. At issue, futures are 114-16. The gain is 3 16/32 points
= 112 ticks × $31.25 × 100 = **$350,000**, which offsets the higher coupon the company must now
pay. A treasurer expecting to *invest* funds later fears rates falling and **buys** futures.

## Hedge ratio

Where the cash position and the contract do not match one for one:

> Number of contracts = (Cash quantity ÷ Contract size) × Hedge ratio

For a direct hedge the ratio is 1. For a **cross hedge** it reflects the relationship between the
two commodities. For interest-rate hedging it uses the ratio of dollar values of a basis point, and
for equity portfolios it uses **beta**:

> Contracts = (Portfolio value ÷ (Index level × Multiplier)) × Beta

A $10,000,000 portfolio with a beta of 1.2, hedged with an E-mini S&P at index 4,000 and a $50
multiplier: contracts = ($10,000,000 ÷ $200,000) × 1.2 = **60 contracts**, sold.

A grain example: a farmer expecting 42,000 bushels hedges with 5,000-bushel contracts. 42,000 ÷
5,000 = 8.4, so **8 contracts** — rounding down leaves 2,000 bushels unhedged, rounding up to 9
would over-hedge by 3,000 and make the excess speculative. The exam accepts nearest whole
contract unless it tells you which way to round.

## Rounding and direction

Two disciplines under time pressure. **Direction**: a hedger who will sell the cash commodity sells
futures. **Rounding**: contract counts are whole numbers, and the exam expects the nearest whole
contract unless it says otherwise. State the direction before computing the size — reversing the
sign is the most expensive error available in this section.
