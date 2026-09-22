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

## The effective price formulas

For a **short hedge**:

> Net selling price = Futures price when hedge was placed + Ending basis

For a **long hedge**:

> Net purchase price = Futures price when hedge was placed + Ending basis

Both are the same formula. The hedger locks in the futures price at initiation and then receives
whatever basis prevails at the end. This is exactly why a hedge converts price risk into basis
risk.

**Worked example.** A processor will buy soybean meal in November. In August, December meal futures
are $330/ton and the processor **buys** futures. In November, cash meal is $342 and December
futures are $338, so the ending basis is **+$4**.

Net purchase price = $330 + $4 = **$334/ton**. Confirm the long way: the processor pays $342 cash,
and gains $338 − $330 = $8 on futures, for a net of **$334**. The two methods must always agree,
and reconciling them is the fastest way to catch an arithmetic slip under exam time pressure.

## Basis and market structure

- **Normal / carrying-charge market**: futures **above** cash, so basis is **negative**. The
  deferred premium reflects storage, insurance, and interest.
- **Inverted market**: futures **below** cash, so basis is **positive**. Immediate scarcity.
- **Convergence**: as delivery approaches, cash and futures converge and the basis approaches zero,
  because at delivery they are the same commodity in the same place. A residual reflects transport
  and quality differences at the delivery point.

Basis behaviour is driven by **local** supply and demand, transport costs, and storage
availability. A local glut weakens basis; local scarcity strengthens it.

## The range of hedging examples

The outline expects the same method applied across markets, not a separate technique for each:
grains, livestock, foodstuffs, metals, energy and **lumber** on the physical side, and **T-Notes,
T-Bonds, T-Bills, three-month SOFR**, **municipals**, currencies and stock indices on the financial
side. In every case the hedger locks in the futures price and takes the ending basis.

For financial instruments the basis behaves the same way but is driven by different factors: the
relationship between **short-term and long-term rates** takes the place of transport and storage,
so a hedge of a long-dated bond with a short-dated contract carries curve risk in place of
location risk.

## Hedge ratio

Where the cash position and the contract do not match one for one:

> Number of contracts = (Cash quantity ÷ Contract size) × Hedge ratio

For a direct hedge the ratio is 1. For a **cross hedge** it reflects the relationship between the
two commodities. For interest-rate hedging it uses the ratio of dollar values of a basis point, and
for equity portfolios it uses **beta**:

> Contracts = (Portfolio value ÷ (Index level × Multiplier)) × Beta

A $10,000,000 portfolio with a beta of 1.2, hedged with an E-mini S&P at index 4,000 and a $50
multiplier: contracts = ($10,000,000 ÷ $200,000) × 1.2 = **60 contracts**, sold.

## Rounding and direction

Two disciplines under time pressure. **Direction**: a hedger who will sell the cash commodity sells
futures. **Rounding**: contract counts are whole numbers, and the exam expects the nearest whole
contract unless it says otherwise. State the direction before computing the size — reversing the
sign is the most expensive error available in this section.
