---
slug: futures-markets
title: Market Structure & General Theory
part: market
topics: [mk.theory]
---

# Market Structure & General Theory

## What a futures market is for

Two economic functions, and the exam expects both by name:

1. **Price discovery** — the continuous public auction produces a forward price that everyone can
   observe and use.
2. **Risk transfer** — hedgers shed price risk; speculators accept it in exchange for expected
   return. Without speculators there is no one to take the other side, which is why the exam treats
   speculation as economically necessary rather than merely tolerated.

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
and seller to every buyer.

Consequences that get examined:

- Neither party carries the other's **credit risk**. The counterparty is the clearinghouse.
- A position can be **offset** at any time by an equal and opposite trade, without finding the
  original counterparty.
- The clearinghouse guarantees performance; it enforces that guarantee through **margin** and
  **daily mark-to-market**.
- Clearing members are liable to the clearinghouse; customers face their FCM, and the FCM faces the
  clearinghouse.

## The regulatory stack

| Layer | Body | Role |
|---|---|---|
| Statute | **Commodity Exchange Act** | The governing federal law |
| Federal regulator | **CFTC** | Five Commissioners, no more than three from one party, appointed by the President with Senate confirmation |
| Self-regulatory organisation | **NFA** | Registration, audit, discipline, arbitration |
| Exchange / DCM | CME Group, ICE, and others | Contract design, trading rules, market surveillance |

The CFTC has exclusive jurisdiction over futures and options on futures. Registration is **with the
CFTC**, but NFA **performs** the registration function.

## Futures versus forwards

| | Futures | Forward |
|---|---|---|
| Terms | **Standardised** | Negotiated |
| Venue | Exchange | Private |
| Counterparty | Clearinghouse | The other party |
| Margin | Required, marked daily | By agreement |
| Offset | Any time, by opposite trade | Requires renegotiation |
| Delivery | Rare — most positions offset | Usual outcome |

The standardisation point matters: in a futures contract, **only the price is negotiated**.
Quantity, quality, delivery months, delivery locations, and tick size are all set by the exchange.

## Open interest

**Open interest** is the number of contracts outstanding that have not been offset or delivered.
Unlike volume, it is not a count of trades — it measures positions in existence.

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
