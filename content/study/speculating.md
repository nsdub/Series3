---
slug: speculating
title: Speculating in Futures
part: market
topics: [mk.speculating]
---

# Speculating in Futures

The calculation drills. Work them in a fixed order: identify direction, count ticks, multiply by
tick value, multiply by contracts.

## Profit and loss

> **P&L = (Exit price − Entry price) × Contract size × Contracts**, signed for direction.

A **long** profits when the price rises; a **short** profits when it falls. For a short, reverse
the sign, or equivalently compute (Entry − Exit).

**Example 1.** Buy 2 December corn at 442'0, sell at 456'4. Move is 14½ cents = 58 quarter-cent
ticks. At $12.50 per tick: 58 × $12.50 × 2 = **$1,450 profit**. Check the other way: $0.145 ×
5,000 bu × 2 = $1,450. The two methods agreeing is the fastest available error check.

**Example 2.** Sell 1 crude at $78.40, buy back at $76.15. Move of $2.25 in the short's favour.
$2.25 × 1,000 bbl = **$2,250 profit**.

**Example 3.** Buy 1 T-Bond at 118-16, sell at 117-08. From 118 16/32 to 117 8/32 is 40 ticks of
1/32 against a long. 40 × $31.25 = **$1,250 loss**.

**Example 4.** Sell 5 gold at $1,842.30, buy back at $1,851.80. Against the short by $9.50. $9.50
× 100 oz × 5 = **$4,750 loss**.

**Example 5.** Buy 3 euro FX at $1.0850, sell at $1.0915. Move of $0.0065 = 130 ticks of
$0.00005 at $6.25, or simply $0.0065 × €125,000 = $812.50 per contract. × 3 = **$2,437.50
profit**.

**Example 6.** Sell 2 E-mini S&P at 5,120.00, buy back at 5,146.50. Against the short by 26.50
points × $50 = $1,325 per contract. × 2 = **$2,650 loss**.

**Example 7.** Buy 1 three-month SOFR at 95.250, sell at 95.400. 15 basis points × $25 = **$375
profit**. The trader was betting that rates would **fall**, and they did.

> [!TESTED] One cent is $50; one 32nd is $31.25; one basis point is $25
> Three conversions cover most of the arithmetic on the paper: grains at $50 per cent per
> 5,000-bushel contract, Treasuries at $31.25 per 32nd, the short-rate contract at $25 per basis
> point. Crude is $10 per cent, gold $10 per 10 cents, the E-mini $50 per index point. Learn these
> as dollar-per-unit figures and the tick table takes care of itself.

## Return on margin

Percentage return is computed on **margin**, not on contract value, and that is where the leverage
becomes visible.

Buy 1 corn at $4.42 with initial margin $1,500; sell at $4.565. Profit $725. Return on margin =
$725 ÷ $1,500 = **48.3%**, on an underlying move of about 3.3%.

## Equity and margin calls

Account equity = cash deposited ± open-trade P&L.

A trader deposits $5,000 and buys 1 contract with initial margin $3,000 and maintenance $2,200.
The position loses $2,100.

Equity is $5,000 − $2,100 = $2,900. Compare against **maintenance**, which for one contract is
$2,200. Equity exceeds it, so **no margin call**.

Change the deposit to $3,000. Equity becomes $900, below maintenance, so a call is issued for
**$2,100** — the amount restoring equity to the **initial** $3,000.

Two disciplines: compare equity against **maintenance** to decide whether a call exists, then
compute the deposit that restores **initial**. Mixing those up is the standard trap.

**A multi-day example.** Initial $2,000, maintenance $1,500, one contract, deposit $2,000.

| Day | Settlement change | Equity | Action |
|---|---|---|---|
| 1 | −$300 | $1,700 | Above maintenance; nothing |
| 2 | −$400 | $1,300 | Below $1,500; **call for $700** to restore $2,000 |
| 3 | +$250 (after call met) | $2,250 | $250 excess may be withdrawn |

Note that on day 2 the call is for $700, not $200: the gap to initial, not to maintenance. And
on day 3 the excess is measured against initial, so the trader may draw only $250, not $750.

> [!GOTCHA] Equity below initial is not a margin call
> After day 1 the trader is $300 short of initial and gets no call, because $1,700 is still above
> maintenance. The trader also cannot withdraw anything, because there is no excess over initial.
> The band between initial and maintenance is where nothing happens in either direction, and
> questions put equity there deliberately.

## Adding and reversing

**Pyramiding** — adding to a winning position, conventionally in decreasing increments. It raises
the average entry on a long and increases exposure precisely as the position becomes large.

**Reversing** — closing and establishing the opposite position. Selling 2 contracts while long 1
leaves the trader **short 1**, because the first contract offsets and the second opens.

**Averaging down** — adding to a losing position to lower the average entry. It increases exposure
in a market that has already gone against the trader, and most prep material treats it as the
error a stop order exists to prevent.

## Round turns and costs

Commission is typically quoted per **round turn** — the complete open and close. A "$10 round turn"
is $10 for both sides combined, not per side. Net P&L subtracts commissions and fees, and exam
questions frequently include a round-turn charge that must be deducted.

## Break-even

For a long: **entry price + costs per unit**. Buy corn at $4.42 with a $50 round turn on a
5,000-bushel contract — $0.01 per bushel — so break-even is **$4.43**. For a short, subtract:
sell at $4.42 and break-even is **$4.41**.

## Reading a question

Most speculating questions follow one script: a position, an entry price, an exit or settlement
price, sometimes a commission, and a request for the dollar result or the margin consequence.
Write the direction down first ("short, so profits on a fall"), then the move in the contract's
own units, then the dollars. A wrong sign is the most common error, and it is always the first
step that produced it.
