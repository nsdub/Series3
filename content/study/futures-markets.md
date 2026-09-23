---
slug: futures-markets
title: Market Structure & General Theory
part: market
topics: [mk.theory]
---

# Market Structure & General Theory

## Cash, forward, futures

Three ways to trade a commodity, and the exam expects you to place any described transaction in
the right one:

- **Cash (spot) market** — the physical commodity changes hands now, at today's price, in whatever
  quantity and grade the two parties agree.
- **Forward contract** — a private agreement to deliver later at a price fixed now. Every term is
  negotiated, each side carries the other's credit risk, and getting out means renegotiating with
  the same counterparty. Forwards between commercial parties are **excluded** from the Commodity
  Exchange Act's definition of a futures contract and are not traded on an exchange.
- **Futures contract** — a forward that has been standardised, listed on an exchange, and
  guaranteed by a clearinghouse. Only the price is negotiated.

## What a futures market is for

Two economic functions, and the exam expects both by name:

1. **Price discovery** — the continuous public auction produces a forward price that everyone can
   observe and use, including people who never trade a contract. A farmer deciding what to plant
   and a lender pricing a crop loan both read it.
2. **Risk transfer** — hedgers shed price risk; speculators accept it in exchange for expected
   return. Without speculators there is no one to take the other side, which is why the exam treats
   speculation as economically necessary rather than merely tolerated.

Futures trading is a **zero-sum** activity in money terms: every dollar a long gains is a dollar a
short loses, before commissions. That is why the market needs a counterparty willing to lose in
exchange for expected return, and why the hedger's "loss" on futures is not a failure of the hedge.

> [!TESTED] Both functions, by name
> A question asking what futures markets provide wants **price discovery** and **risk transfer**
> (sometimes phrased as "risk shifting"). Distractors offer capital formation, guaranteed profit,
> or price stabilisation. Futures markets do not stabilise prices and do not raise capital.

## The participants

**Hedgers** hold or will hold a cash-market position and use futures to offset its price risk.
**Speculators** hold no cash position and trade to profit from price change. **Arbitrageurs**
exploit price differences between related markets and, in doing so, keep them aligned.

Floor categories, where floor trading persists: **scalpers** trade tiny moves in enormous size and
provide the bulk of short-term liquidity; **day traders** hold positions within a session;
**position traders** hold for days or weeks.

## The clearinghouse

The structural feature that makes futures different from a forward. When a trade is executed, the
clearing organisation **interposes itself** between the two sides: it becomes buyer to every seller
and seller to every buyer. Under the Act it is registered as a **derivatives clearing
organisation**.

Consequences that get examined:

- Neither party carries the other's **credit risk**. The counterparty is the clearinghouse.
- A position can be **offset** at any time by an equal and opposite trade, without finding the
  original counterparty.
- The clearinghouse guarantees performance; it enforces that guarantee through **margin** and
  **daily mark-to-market**.
- Clearing members are liable to the clearinghouse; customers face their FCM, and the FCM faces the
  clearinghouse. A customer never has a claim on the clearinghouse directly.

The guarantee is backed in layers: the defaulting member's own margin first, then that member's
contribution to the **guaranty fund**, then the clearinghouse's own capital, then the other
members' guaranty-fund contributions.

## The regulatory stack

| Layer | Body | Role |
|---|---|---|
| Statute | **Commodity Exchange Act** (1936) | The governing federal law |
| Federal regulator | **CFTC** (created 1974) | Five Commissioners, no more than three from one party, appointed by the President with Senate confirmation to staggered five-year terms |
| Self-regulatory organisation | **NFA** (began operations 1982) | Registration, audit, discipline, arbitration |
| Exchange / DCM | CME Group, ICE, and others | Contract design, trading rules, market surveillance |
| Clearing / DCO | CME Clearing, ICE Clear and others | Guarantee, margin, settlement |

The CFTC has **exclusive jurisdiction** over futures and options on futures. The SEC regulates
securities; **security futures** (futures on single stocks and narrow indices) are regulated
jointly. Registration is **with the CFTC**, but NFA **performs** the registration function.

An exchange is a **designated contract market**. It writes the contract, sets trading hours, tick
size, price limits and position limits, and enforces its own rules, subject to CFTC oversight and
the Act's core principles. Exchange membership is a seat, held by individuals and firms; a
non-member trades through a member.

> [!GOTCHA] Who registers whom
> Registration is *with the CFTC*; NFA *processes* it. A question stating that a firm "registers
> with NFA" is wrong on the words, and a question stating that the CFTC processes applications is
> wrong on the mechanics. The exam tests both halves.

## Futures versus forwards

| | Futures | Forward |
|---|---|---|
| Terms | **Standardised** | Negotiated |
| Venue | Exchange | Private |
| Counterparty | Clearinghouse | The other party |
| Margin | Required, marked daily | By agreement |
| Offset | Any time, by opposite trade | Requires renegotiation |
| Delivery | Rare — most positions offset | Usual outcome |
| Regulation | CEA, CFTC, exchange | General contract law |

The standardisation point matters: in a futures contract, **only the price is negotiated**.
Quantity, quality, delivery months, delivery locations, and tick size are all set by the exchange.

## Open interest

**Open interest** is the number of contracts outstanding that have not been offset or delivered.
Unlike volume, it is not a count of trades — it measures positions in existence. It counts **one
side** only: one long and one short together are one contract of open interest, not two.

How a trade changes it:

| Buyer | Seller | Open interest |
|---|---|---|
| Opening new long | Opening new short | **Rises** by one |
| Opening new long | Closing existing long | Unchanged |
| Closing existing short | Opening new short | Unchanged |
| Closing existing short | Closing existing long | **Falls** by one |

Open interest is zero when a contract is first listed, builds through its life, and falls to zero
at expiry. Rising open interest with rising price is conventionally read as new buying and a
confirming trend; rising price on falling open interest suggests short covering, which is a weaker
signal.

> [!GOTCHA] Volume counts trades; open interest counts positions
> Every trade adds one to volume. Whether it changes open interest depends on whether **each
> side** is opening or closing. When one side opens and the other closes, the contract simply
> changes hands and open interest is unchanged. Questions give you both sides and expect you to
> work the table, not guess from the direction of the price.
