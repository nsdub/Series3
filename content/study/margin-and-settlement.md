---
slug: margin-and-settlement
title: Margin, Settlement, Delivery & Exercise
part: market
topics: [mk.margin]
---

# Margin, Settlement, Delivery & Exercise

## Futures margin is not securities margin

The most important sentence in this section: futures margin is a **performance bond**, not a
partial payment and not a loan. Nothing is borrowed, so **no interest is charged**, and the
customer retains ownership of the deposited funds. Securities margin is a down payment on a
purchase financed by the broker; futures margin is a good-faith deposit securing performance.

Typical margin is **2–10%** of contract value, which is where the leverage comes from.

## Who sets it, and what it can be paid in

- The **exchange** (through its clearinghouse) sets **minimum** margin levels for each contract,
  and changes them with volatility. The **CFTC does not set margin**.
- An **FCM may require more** than the exchange minimum from its customers. It may never require
  less.
- **Initial margin** may be posted in cash or in acceptable collateral such as **Treasury
  bills**, taken at a haircut. Losses settled through daily marking to market are paid in
  **cash**.
- A **clearing member** posts margin to the clearinghouse on its customers' positions; the FCM
  collects from the customer. Each link in the chain is separately margined.

> [!GOTCHA] Margin is set by exchanges, not by the CFTC
> Distractors love "set by the CFTC" and "set by NFA". Neither sets futures margin. The exchange
> sets the minimum; the FCM may raise it for its own customers. A question about who can require
> *more* than the minimum wants the FCM; who sets the *minimum* wants the exchange.

## Initial and maintenance

- **Initial margin** — deposited to open a position. Also called **original margin**.
- **Maintenance margin** — the level equity must not fall below. For a speculative account it is
  set below initial, typically around 75% of it; hedge accounts are often margined at initial
  equal to maintenance.

The rule that generates the most questions:

> When equity falls **below maintenance**, the customer receives a margin call and must restore
> equity to the **full initial margin level** — not merely back up to maintenance.

Worked example. Initial $3,000, maintenance $2,200. A trader deposits $3,000 and the position
loses $900, leaving equity of $2,100. That is below maintenance, so a call is issued. The required
deposit is **$900**, restoring equity to $3,000 — the initial level. Depositing $100 to reach
maintenance is **not** sufficient.

If equity falls but remains **at or above** maintenance, there is **no call**. A loss of $700
leaving $2,300 requires nothing.

Funds **above** initial margin may be withdrawn. Equity of $3,400 against initial of $3,000 leaves
$400 available, called **excess equity** or **excess margin**.

> [!GOTCHA] Test against maintenance, restore to initial
> Two different numbers do two different jobs. Whether a call exists is decided by comparing
> equity to **maintenance**. How much to deposit is decided by the gap to **initial**. The
> standard wrong answer deposits only enough to get back to maintenance. The other standard
> wrong answer issues a call when equity is below initial but still above maintenance.

**Multi-contract example.** A trader buys **3** December corn at $4.50 with initial margin $1,500
and maintenance $1,100 per contract, depositing exactly the initial, $4,500. Corn settles at
$4.41. The loss is 9 cents × $50 × 3 = $1,350, so equity is $3,150. Maintenance on three contracts
is $3,300; equity is below it, so a call is issued for $4,500 − $3,150 = **$1,350**, back to
initial. Had corn settled at $4.43, the loss would be $1,050, equity $3,450, above $3,300, and
there would be **no call**.

Margin calls must be met **promptly**. Failure permits the FCM to liquidate, and the customer
remains liable for a resulting **debit balance**. An FCM is not obliged to wait for a customer to
come up with the money.

**Hedge margins are lower than speculative margins**, because the hedger's futures position offsets
a cash position. **Spread margins** are lower again, because the two legs partly offset.

## Mark to market and variation margin

Every position is **marked to market daily** against the settlement price. Gains are credited and
losses debited to the account that same day. **Variation margin** is the cash that moves as a
result. Some older material uses "variation margin" for the deposit a customer makes to answer
a maintenance call; the outline lists "maintenance/variation" as one item, so read the term from
context. This daily settlement is what keeps clearinghouse exposure to a single day's move.

Account **equity** is therefore cash deposited plus or minus every day's settlement, which is the
same thing as deposits plus or minus open-trade profit and loss. A long who bought at $4.50 with
the market now at $4.60 has had the 10 cents credited already; nothing is "unrealised" for
margin purposes.

## Price limits

Many contracts have a **daily price limit**: the maximum move from the previous settlement.

- **Limit up** — the price has risen the maximum permitted. Trading may occur at or below the
  limit price, but not above.
- **Limit down** — fallen the maximum. Trading at or above only.
- **Locked limit** — the market is at the limit with orders unfilled on one side, so no trading
  occurs. A trader cannot exit.

Many contracts have **expanded limits**: after a limit-up or limit-down close, the next session's
limit is widened, and several contracts remove limits altogether in the spot month so the
contract can converge to cash.

**Circuit breakers** are a related but distinct mechanism, used mainly in stock index futures. Where
a daily price limit caps the move for the session, a circuit breaker **halts trading** for a defined
period once the market falls by a set percentage, and halts it for the day at a deeper threshold.
The equity-index breakers are set at declines of **7%, 13% and 20%**: the first two pause
trading, the third ends it for the day. The purpose is to interrupt a disorderly decline and let
information reach participants, rather than to bound the price.

Locked-limit markets are the concrete reason the risk disclosure statement warns that it may be
**difficult or impossible to liquidate a position** at a limit move, and why a **stop-loss order
may not limit losses**.

> [!TESTED] Limit up does not mean trading stops
> At limit up, trading continues **at or below** the limit price; it is only *above* the limit
> that no trade may print. Trading stops only when the market is **locked**: bids at the limit
> with no sellers. The distinction between "limit" and "locked limit" is asked directly.

## Documentation

Two documents sit behind a margined account. The **margin agreement** sets out the customer's
obligation to meet calls and the firm's right to liquidate if they are not met. The **transfer of
funds agreement** authorises the firm to move money between the customer's accounts — from a
securities account to a futures account, say — to meet a call, which is what allows a call to be
satisfied without fresh funds arriving.

## Delivery

- The **short initiates** delivery; the **clearinghouse assigns** to a long, conventionally the
  **oldest long**.
- The short chooses timing within the delivery period, deliverable **grade**, and **location** —
  collectively the **seller's option**.
- A long wishing to avoid delivery must offset **before first notice day**.
- Warehouse receipts or shipping certificates transfer title on delivery.
- The long pays the **invoice price** — the settlement price on the day of the notice, adjusted
  for grade and location differentials — in full. The margin previously posted is released; it
  was never part of the price.

## Options exercise and assignment

Options on futures are **American style** — exercisable any time before expiry — with some
exceptions.

Exercise produces a **futures position**, not the physical commodity:

| | Holder receives | Writer receives |
|---|---|---|
| **Call exercised** | **Long** futures at the strike | **Short** futures at the strike |
| **Put exercised** | **Short** futures at the strike | **Long** futures at the strike |

The holder submits an exercise notice through the FCM to the clearinghouse. Assignment is
allocated by the clearinghouse among writers of that series, typically at random, and the writer
learns of it the next morning. Both positions are then marked to market from the strike.

**Worked exercise.** A trader holds a December corn $4.50 call and exercises with December futures
at $4.71. The trader receives a long futures position at $4.50, which is immediately marked to
$4.71: a credit of 21 cents × $50 = **$1,050**. The assigned writer receives a short at $4.50 and
is debited the same $1,050. The trader now holds a futures position and must post futures margin
on it, or offset.

**Margin on options** is asymmetric and examined directly:

- The **buyer** pays the premium in full and posts **no margin**. Maximum loss is the premium.
- The **writer** posts margin, because the writer's loss is open-ended on a call and very large on
  a put. A **covered** writer — short a call against a long futures position — has reduced margin.

## Settlement price

The **settlement price** is determined by the exchange from trading at the close, and is the basis
for marking to market, for margin calculation, for invoicing delivery, and for daily price limits
the following session. It is not simply the last trade — it is an exchange determination, and a
thin or erratic close may produce a settlement different from the final print.
