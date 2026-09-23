---
slug: futures-terminology
title: Futures Terminology
part: market
topics: [mk.terms]
---

# Futures Terminology

Vocabulary is tested directly and repeatedly. A finance background supplies most of the concepts;
the futures-specific usage is what to check.

## Position and direction

- **Long** — bought, benefits from a price rise. **Short** — sold, benefits from a fall. A futures
  short requires no borrowing; selling first is ordinary and carries no locate requirement.
- **Offset** — closing by an equal and opposite trade in the **same contract and month**. Buying
  December corn does not offset a short in March corn; that is a spread, and both legs stay open.
- **Open interest** — contracts outstanding, not yet offset or delivered.
- **Volume** — contracts traded in a session.
- **Round turn** — one opening trade and its offset, which is how commission is quoted.

## The three markets

- **Cash / spot** — the physical, for immediate delivery. **Spot price** is the price for delivery
  now.
- **Forward** — a negotiated private contract for later delivery, not exchange-traded.
- **Futures** — the standardised, exchange-traded, clearinghouse-guaranteed version.

## Market shape

- **Carrying charges** — the cost of holding the physical: storage, insurance, interest.
- **Normal market / contango** — deferred months trade **above** nearby, reflecting carry. Also
  called a **carrying-charge market** or, in older prep material, a **premium market**.
- **Inverted market / backwardation** — deferred months trade **below** nearby. Signals immediate
  scarcity: the market pays a premium for the commodity now. Older material calls it a **discount
  market**.
- **Full carry** — the deferred premium equals the full cost of carry. It cannot durably exceed
  full carry, because arbitrage — buy cash, sell deferred, store — becomes profitable.
- **Convergence** — cash and futures converge as delivery approaches, because at delivery they are
  the same thing.

> [!GOTCHA] Reason from the prices, not the labels
> "Contango" and "backwardation" are tested as *which month is higher*. Deferred above nearby is
> normal; nearby above deferred is inverted. A question may describe an inverted market without
> naming it — "July corn at $4.80 and December at $4.55" — and ask what it signals. Answer:
> immediate scarcity, nearby demand, and no arbitrage cap on how far the inversion can go.

## Delivery vocabulary

- **First notice day** — first day a delivery notice may be issued.
- **Last trading day** — final trading session for that contract month.
- **Delivery month / spot month / nearby** — the contract nearest delivery. **Deferred / back
  months** — later ones. **Front month** — the nearest actively traded.
- **Notice of intention to deliver** — the short's instrument for starting delivery.
- **Warehouse receipt** — the document transferring title to stored commodity. A **shipping
  certificate** is the equivalent for commodities delivered by shipment rather than from store.
- **Retender** — a long who receives a notice sells futures and passes the notice on, where the
  exchange allows it.
- **Cash settlement** — final settlement in cash against an index, no physical delivery.
- **EFP / ex-pit** — a privately negotiated exchange of a cash position for a futures position,
  reported to the exchange.

## Price and quantity

- **Tick** — minimum price fluctuation. **Point** — a larger, contract-specific unit.
- **Daily price limit**, **limit up**, **limit down**, **locked limit**.
- **Settlement price** — exchange-determined closing value used for marking to market.
- **Basis** — cash price minus futures price.
- **Contract value / notional** — price × contract size.

## Participants and firms

- **FCM**, **IB**, **CPO**, **CTA**, **AP** — see *Registration Categories*.
- **Scalper** — trades minimal price increments in size, supplying liquidity.
- **Hedger** — offsets a cash-market exposure. **Speculator** — takes on risk for return.
- **Commercial** — a market participant with a cash-market business; the Commitments of Traders
  report groups these as the hedging side. **Non-commercial** — everyone else, read as the
  speculative side.
- **Local** — a floor trader trading their own account.
- **Clearing member / non-clearing member** — whether the firm faces the clearinghouse directly.

## Market condition

- **Liquidity** — the ability to transact size without moving the price.
- **Bid / ask / spread** — the quoted buying price, selling price, and the gap between them.
- **Volatility** — magnitude of price variation, and the primary driver of option premiums.
- **Thin market** — low volume and open interest, so a modest order moves the price.
- **Liquidating market** — prices falling with open interest falling: longs selling out with no
  new buyers. Older material calls this **technically weak**; rising prices on rising open
  interest is **technically strong**.
- **Contingency order** — the older collective name for any order that executes only when a
  condition is met: stops, market-if-touched, market-on-close.
- **Registered commodity representative (RCR)** — an older name for an associated person that
  some practice material still uses.

## Commonly confused pairs

**Volume versus open interest.** One trade between two participants creates one unit of volume.
Whether open interest moves depends on whether each side is opening or closing.

**Speculator versus hedger, for regulatory purposes.** The distinction drives margin level,
position-limit treatment, and account designation. A **bona fide hedger may exceed speculative
position limits**; a speculator may not.

**Offset versus delivery.** Offset closes the obligation by trading; delivery discharges it by
performing. Fewer than 2% of contracts reach delivery.

**Contango versus backwardation.** Contango is the normal, carry-driven shape. Backwardation
signals immediate shortage. Do not reason from the names — reason from whether deferred is above
or below nearby.

**Margin in futures versus margin in securities.** A futures margin is a **performance bond**; no
money is borrowed and no interest is charged. Securities margin is a loan against a purchase.

> [!TESTED] Performance bond, not a down payment
> The exam's favourite terminology question. Futures margin is a good-faith deposit that secures
> performance. It is not partial payment, not a loan, and earns the customer no ownership of
> anything. Any option describing it as "the portion of the purchase price paid up front" is a
> securities answer and is wrong.
