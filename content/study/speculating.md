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

## Adding and reversing

**Pyramiding** — adding to a winning position, conventionally in decreasing increments. It raises
the average entry on a long and increases exposure precisely as the position becomes large.

**Reversing** — closing and establishing the opposite position. Selling 2 contracts while long 1
leaves the trader **short 1**, because the first contract offsets and the second opens.

## Round turns and costs

Commission is typically quoted per **round turn** — the complete open and close. A "$10 round turn"
is $10 for both sides combined, not per side. Net P&L subtracts commissions and fees, and exam
questions frequently include a round-turn charge that must be deducted.

## Break-even

For a long: **entry price + costs per unit**. Buy corn at $4.42 with a $50 round turn on a
5,000-bushel contract — $0.01 per bushel — so break-even is **$4.43**. For a short, subtract.
