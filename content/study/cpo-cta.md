---
slug: cpo-cta
title: CPO & CTA Obligations
part: regulations
topics: [reg.cpo-cta]
---

# CPO & CTA Obligations

## Who is who

A **Commodity Pool Operator** operates a collective investment vehicle that trades commodity
interests and solicits or accepts funds for it. A **Commodity Trading Advisor** advises others on
commodity interests for compensation — whether through managed accounts, a newsletter, or a
trading system.

The distinguishing test is **pooled funds**. Advise ten separate managed accounts and you are a
CTA; combine the same ten investors into one trading vehicle and you are a CPO.

The **pool itself is not registered**; the operator is. A CTA does not hold client money: it
trades the client's account at an FCM under a power of attorney, and any funds it accepts would
make it an FCM or a CPO. Rule **2-13** applies the CFTC's Part 4 regulations to NFA Members, so a
Part 4 breach is also an NFA violation.

## Exemptions

**CTA — Regulation 4.14(a)(10):** an advisor who has furnished advice to **not more than 15
persons** in the preceding 12 months and does not hold itself out generally to the public as a
CTA. Both conditions must hold. Public holding-out destroys the exemption regardless of client
count. This exemption is the statute's own, CEA Section 4m(1), so it is **self-executing**:
nothing is filed and nothing is affirmed. The advisor is still a CTA, still inside the
anti-fraud provisions, and merely relieved of registering.

**CPO — Regulation 4.13:** several exemptions, of which 4.13(a)(3), the *de minimis* trading
exemption, is the best known — the **de minimis exemption**. The pool's interests must be exempt from registration under the
Securities Act and offered without marketing to the public, the pool may not be marketed as a
vehicle for trading commodity interests, and its trading must satisfy **one** of two ceilings,
at the operator's election:

| Test | Ceiling | What it measures |
|---|---|---|
| **Margin test** | Initial margin plus option premiums at or below **5%** of the pool's liquidation value | Capital committed to the clearinghouse |
| **Notional test** | Aggregate net notional value of commodity positions at or below **100%** of liquidation value | Economic exposure, whatever it cost to obtain |

Liquidation value is net asset value marked to market, unrealised profit and loss included.
Notional is contracts × contract size × price; positions in the same underlying may be netted,
positions in different commodities may not.

The two tests catch opposite shapes of fund. A $10,000,000 pool holding 100 crude oil futures at
$70 has $7,000,000 of notional, 70% and inside, but roughly $600,000 of margin, 6% and outside —
it elects the notional test. The same pool holding 20 three-month SOFR futures has $20,000,000 of
notional, 200% and far outside, but about $10,000 of margin, 0.1% — it elects the margin test. A
pool outside both has no 4.13(a)(3).

Both ceilings are measured **at the time the most recent position was established**, not
continuously. A pool carried past the ceiling by a market move has not lost the exemption; a pool
that establishes a new position while past it has.

**Regulation 4.7** relieves a registered CPO or CTA of much of the disclosure, reporting, and
recordkeeping burden where participation is limited to **Qualified Eligible Persons**. Anti-fraud
provisions continue to apply — 4.7 relieves paperwork, never honesty.

## Filing the exemption

- **4.13 exemptions** and the CTA exemption in **4.14(a)(8)** are claimed by a **notice** filed
  with **NFA**, electronically, through its Exemption System. The exemptions are CFTC regulations;
  NFA operates the filing on the Commission's behalf.
- It is a **notice, not an application**: effective **on filing**, with no review and no
  approval.
- Those exemptions require an **annual affirmation**, within **60 days of the calendar year end**. An
  operator that misses the affirmation has its exemption withdrawn by NFA and is doing registrable
  business unregistered, however clean its substantive compliance.
- The **4.7** notice is also filed with NFA and effective on filing, and carries **no** annual
  affirmation.
- **4.14(a)(10)** — the not-more-than-15-persons exemption — files nothing and affirms nothing.
- A **hedge exemption** from speculative position limits is a different filing to a different
  recipient: the exchange for exchange-set limits, the CFTC for federal limits.

> [!GOTCHA] The 4.13 exemption is not self-executing; the 15-person exemption is
> An operator who satisfies every 4.13(a)(3) condition but never files the notice has no
> exemption and is operating unregistered. An advisor inside the 15-person carve-out has nothing
> to file, because the statute itself exempts them from registering; they remain a CTA. Questions test the
> pair together; the answer turns on which exemption is named.

## Disclosure Documents

Covered in detail under *Risk Disclosure & Disclosure Documents*. The essentials for this section:

- Delivered by a CPO no later than the **subscription agreement**, and by a CTA no later than
  the **advisory agreement**, with a signed acknowledgement of receipt required of CTA clients
- **Filed with NFA** and accepted before use
- May not be dated more than **12 months** before use
- Amended within **21 days** of a material change
- Must contain the **break-even analysis**, itemised **fees**, **principal risk factors**,
  **performance** for five years or the life of the programme, **worst monthly** and **worst
  peak-to-valley drawdown**, and **material litigation** from the past five years

## Reporting to participants

A registered CPO must provide pool participants with:

- An **account statement** — at least **monthly** for a pool with net assets of more than
  **$500,000**, otherwise at least **quarterly** — within **30 days** of the period end, showing
  the pool's net asset value, the change in NAV, and the participant's interest
- An **Annual Report**, **certified by an independent public accountant**, distributed within
  **90 days** of the pool's fiscal year end and filed with NFA

A CTA must keep records supporting every performance claim and must be able to substantiate its
track record on demand. A track record belongs to the **trading programme**; a CTA may not present
another firm's record as its own, and must keep its books for five years like every other
registrant.

> [!TESTED] Monthly over $500,000, quarterly under, annual report in 90 days
> Three figures make up the reporting question: pools with net assets above **$500,000** send
> statements **monthly**, smaller pools **quarterly**, and every pool distributes a **certified
> annual report** within **90 days** of year end. Distractors swap monthly and quarterly, or
> offer 60 or 120 days.

## Loans from a pool — Rule 2-45

A commodity pool may **not** lend money to its own CPO, or to any affiliated or related entity.
Since a 2026 amendment the rule carries three narrow exceptions: a CPO that is, or is affiliated
with, an SEC-registered adviser managing at least $1.5 billion, lending from a 4.13 or 4.7 pool on
terms that are commercially reasonable and fair to participants, with monitoring and records; pools
that are registered investment companies or business development companies; and the transactions
listed in Interpretive Notice 9062. Outside those, the prohibition does not turn on the interest
rate, the security offered, or the participants' consent.

## Pool operation

Pool funds must be held **in the pool's own name**, and the pool must be operated as a **separate
legal entity** from its operator (Regulation 4.20). A CPO may not commingle pool property with its
own or with another pool's, may not receive subscriptions in its own name, and may not use one
pool's assets to meet another's obligations.

Every pool participant must receive the required reports regardless of participation size, and the
CPO must maintain records of subscriptions, redemptions, and each participant's interest.
