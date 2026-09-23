---
slug: segregation
title: Segregation of Customer Funds
part: regulations
topics: [reg.segregation]
---

# Segregation of Customer Funds

Segregation is the structural protection that stands behind every futures customer, and it is
examined both conceptually and mechanically.

## The core requirement — CEA Section 4d and CFTC Regulation 1.20

An FCM must **segregate** all money, securities, and property received from customers to margin,
guarantee, or secure futures trades. Segregated funds:

- Must be held **separately** from the FCM's own funds
- **May not be commingled** with the firm's proprietary funds
- **May not be used** to margin, secure, or guarantee the trades of any person other than the
  customer for whom they are held — critically, they may **not** be used to fund the FCM's own
  trading or another customer's deficit (Regulation 1.22)
- Must be held in an account **titled** to show they are customer-segregated funds
- Require a **written acknowledgement** from the depository bank, clearing organisation, or other
  FCM that the funds are customer funds and may not be used to offset the FCM's own debts

Segregated funds may be commingled with **other customers'** segregated funds in one account;
what they may never touch is the firm's money. Customers' funds are held collectively, which is
what makes the pro rata sharing in bankruptcy possible.

The FCM must compute its segregation requirement **daily**, as of the close of each business day,
and file the computation with its regulator. If the amount actually held is less than the amount
owed to customers, the FCM is **undersegregated** and must give **immediate notice** to the CFTC
and its designated self-regulatory organisation.

An FCM may deposit **its own funds** into segregation as a buffer — this is the **residual
interest** or "excess segregated funds" — and doing so is permitted and prudent. The prohibition
runs one way: customer funds may not leave, firm funds may enter. Since 2013 the FCM must keep a
**targeted residual interest** sufficient to cover the aggregate **undermargined amounts** of its
customers, so that one customer's margin deficit is never covered by another customer's money.

> [!GOTCHA] The FCM may add its own money; it may not borrow the customers'
> Two statements that sound symmetrical and are not. Depositing firm funds into the segregated
> account is legal and encouraged (residual interest). Withdrawing customer funds to meet the
> firm's obligations, even briefly, even against collateral, is a segregation violation. So is
> using one customer's excess to cover another customer's deficit. The direction is everything.

## Three separate pools

| Pool | Regulation | Covers |
|---|---|---|
| **Segregated** | 1.20 | US futures and options on US futures |
| **Secured amount** | **30.7** | Foreign futures and foreign options |
| **Cleared swaps customer account** | Part 22 (LSOC) | Cleared swaps |

Funds may **not be moved between** these pools to cover a shortfall in another. A common exam item
tests whether a customer's US futures margin can be used against a foreign futures deficit; it
cannot.

## Bankruptcy

If an FCM fails, customer segregated funds are **not** part of the FCM's bankruptcy estate in the
ordinary sense. Customers share **pro rata** within their account class in the property of that
class. That pro rata sharing is the point candidates miss: segregation does not guarantee any
individual customer is made whole; it gives the customer class priority and then divides what
exists proportionally.

Customers are **unsecured general creditors** for any shortfall beyond the segregated pool. There
is **no SIPC equivalent** for futures — no insurance fund makes up a segregation deficiency. The
rules are in **Part 190** and Subchapter IV of Chapter 7 of the Bankruptcy Code, and the
possibility is disclosed to every customer in the bankruptcy disclosure statement.

> [!TESTED] Pro rata, not first in line, not insured
> The bankruptcy question always has the same shape. A customer with $100,000 in a failed FCM
> that is 20% short in segregation recovers about $80,000 from the pool, shares pro rata with
> every other futures customer, and is an unsecured creditor for the rest. There is no SIPC, no
> FDIC, no guarantee fund. Options that promise full recovery, priority over other customers,
> or insurance are wrong.

## Where segregated funds may be held

Permitted depositories under Regulation 1.20 are **banks and trust companies**, **derivatives
clearing organisations**, and **other FCMs**; Regulation 1.49 governs the currency and location of
those deposits. Investments of segregated funds are restricted by **Regulation 1.25** to a defined
list of high-quality instruments — US government securities, certain municipal and
government-sponsored-enterprise securities, money market funds meeting specified conditions. Under
Regulation 1.29 the FCM keeps the interest earned and bears any loss on those investments; the
customer's balance is not reduced by them.

## Introducing brokers

An IB may not hold customer funds at all, so it has nothing to segregate. Any cheque an IB
receives must be payable to the carrying FCM and forwarded promptly (Regulation 1.57). An IB that
deposits customer money in its own account has both violated 1.57 and acted as an unregistered
FCM.
