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
- **Position limits** and **trading hours**

> [!TESTED] Only the price is negotiated
> Any question listing contract terms and asking which one the buyer and seller agree between
> themselves has one answer: **price**. Quantity, grade, month, location and tick are all the
> exchange's.

## Delivery months

Every futures contract belongs to a delivery month, and questions name it in plain words: "a
farmer sells December corn futures", "a refiner buys June crude oil futures". Keeping track of
which month is being traded is all a question asks of you here.

Not every commodity lists every month. Corn trades only March, May, July, September and December,
months set by the growing season. The harvest splits them into old-crop months, before it, and
new-crop months, after it; the dividing line is the **crop year**, which runs from one harvest to
the next. Crude oil, by contrast, lists every month of the year.

## Reading a price screen (not on the exam)

Price screens shorten the month to a single letter. NFA's Series 3 outline does not list these
codes, so treat the table as reference, not something to memorise:

| Jan | Feb | Mar | Apr | May | Jun | Jul | Aug | Sep | Oct | Nov | Dec |
|---|---|---|---|---|---|---|---|---|---|---|---|
| F | G | H | J | K | M | N | Q | U | V | X | Z |

A screen symbol strings three things together: the exchange's code for the commodity, the month
letter, and the last digit of the year. On CME, December 2026 corn appears as `ZCZ6`: the code
for corn, then Z for December, then 6 for 2026. Those commodity codes are exchange conventions you would look up, not something the exam
expects you to know.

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
| Oats | 5,000 bu | 1/4 cent/bu | $12.50 |
| Soybean meal | 100 tons | $0.10/ton | $10.00 |
| Soybean oil | 60,000 lb | $0.0001/lb | $6.00 |
| Live cattle | 40,000 lb | $0.00025/lb | $10.00 |
| Feeder cattle | 50,000 lb | $0.00025/lb | $12.50 |
| Lean hogs | 40,000 lb | $0.00025/lb | $10.00 |
| Crude oil | 1,000 bbl | $0.01/bbl | **$10.00** |
| Heating oil, RBOB gasoline | 42,000 gal | $0.0001/gal | $4.20 |
| Natural gas | 10,000 MMBtu | $0.001/MMBtu | $10.00 |
| Gold | 100 oz | $0.10/oz | $10.00 |
| Silver | 5,000 oz | $0.005/oz | $25.00 |
| Copper | 25,000 lb | $0.0005/lb | $12.50 |
| T-Bond | $100,000 face | 1/32 point | **$31.25** |
| 10-yr T-Note | $100,000 face | 1/2 of 1/32 | $15.625 |
| Three-month SOFR (formerly Eurodollar) | $1,000,000 | 0.005 (½ bp) | $12.50 (1 bp = **$25**) |
| Euro FX | €125,000 | $0.00005 | $6.25 |
| Japanese yen | ¥12,500,000 | $0.0000005 | $6.25 |
| British pound | £62,500 | $0.0001 | $6.25 |
| E-mini S&P 500 | $50 × index | 0.25 index pt | $12.50 |

The general method matters more than the table: **tick value = contract size × tick size**. A
question giving an unfamiliar contract expects you to multiply, not to recall. The same method
gives **contract value = contract size × price**: gold at $2,400 is 100 × $2,400 = $240,000 per
contract.

The three-month interest-rate contract is priced as **100 minus the annualised rate**, so a price
of 95.50 implies 4.50%. One basis point on $1,000,000 for three months is $1,000,000 × 0.0001 × ¼
= **$25**. Older material calls this contract the Eurodollar; CME converted Eurodollars to SOFR
in 2023, and the arithmetic is identical.

> [!GOTCHA] Rates up, price down
> Because the short-rate contract is quoted as 100 minus the rate, a trader who expects **rates
> to rise** **sells** it. The same applies to T-Bonds and T-Notes, quoted on price: rising yields
> mean falling prices. Questions describe a rate view and ask for the position; always translate
> the rate view into a price view first.

## Grain price quotation

Grains are quoted in **cents per bushel**, and the fraction after the apostrophe is in
**eighths** of a cent, a survival from the era when the tick was one eighth. The minimum tick
today is a **quarter** cent, so the last digit is always 0, 2, 4 or 6: `'2` is 2/8 (a quarter),
`'4` is 4/8 (a half), `'6` is 6/8 (three quarters).

A quote of `458'4` on a 5,000-bushel contract means 458½ cents, so the contract is worth 5,000 ×
$4.585 = **$22,925**. A move from 458'4 to 460'0 is 1½ cents, or 6 ticks of a quarter-cent, or 6 ×
$12.50 = **$75**. One full cent is **$50** on a 5,000-bushel contract, which is the fastest
conversion to keep in mind: cents moved × $50.

## Treasury quotation

T-Bonds and T-Notes are quoted in **points and 32nds** of a $100,000 face amount. A quote of
`118-16` means 118 and 16/32 percent of par, so 1.18500 × $100,000 = **$118,500**. One full point
is $1,000; one 32nd is **$31.25**. The 10-year note ticks in half-32nds, written `118-165` for
118 and 16.5/32.

Note the inverse relationship: **prices and yields move opposite**. A trader expecting rates to
rise sells interest-rate futures.

## Currency quotation

Currency futures are quoted in **US dollars per unit of the foreign currency** — dollars per
euro, dollars per yen — which is the reverse of how some cash markets quote. A long euro futures
position profits when the euro strengthens against the dollar. An American importer who will pay
euros later is exposed to a stronger euro and **buys** euro futures.

## Delivery mechanics

Most positions are **offset** rather than delivered — under 2% of contracts go to delivery. When
delivery does occur:

- The **short initiates** delivery by issuing a **notice of intention to deliver**. The short
  chooses when within the delivery period, which grade, and which approved location.
- The clearinghouse **assigns** the notice to a long, conventionally the **oldest outstanding
  long** position.
- **First notice day** is the first day a delivery notice may be issued. A long who does not want
  delivery must be out **before first notice day**, which for most physically delivered contracts
  precedes last trading day.
- **Last trading day** is the final day the contract trades.
- The long pays the **invoice price**: the settlement price on the day the notice was issued,
  adjusted by the exchange's grade and location premiums or discounts, times the contract
  quantity. Payment is made against the warehouse receipt or shipping certificate.
- On some exchanges a long who receives a notice and does not want the goods may **retender**:
  sell futures and pass the notice on, at a cost.

The short's control over timing, grade, and location is called the **seller's option**, and it is
why the nearby contract tends to trade at a discount to the value of the most desirable deliverable
grade.

> [!GOTCHA] The short starts delivery; the long is assigned
> Delivery is never initiated by the long, and never by the exchange. The short issues the
> notice; the clearinghouse assigns it. A long who "does not want delivery" must **offset before
> first notice day**, not before last trading day. Two separate dates; the exam swaps them.

An **exchange for physical**, or **EFP**, is the main exception to competitive execution. Two
parties holding opposite cash and futures positions agree privately to swap them: one delivers the
cash commodity and takes over the other's futures position. It is permitted because each side has a
genuine cash position, and it is reported to the exchange rather than matched on the order book.
EFPs are also called **ex-pit** transactions for that reason.

**Cash-settled** contracts — stock indices, three-month SOFR, feeder cattle, lean hogs — have no
delivery. The final settlement is a cash payment against a reference index or price, and there is
no first notice day: a position simply settles to the final price on the last trading day.
