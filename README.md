# Sales Desk — inquiry-to-cash CRM for a manufacturer

> A single page that follows every deal from enquiry to quote, order, invoice and cash. Salesmen, collectors and the CEO all work from the same live numbers.

**Live demo (synthetic data):** https://chitransh1410.github.io/sales-desk-crm/

![My day — the whole funnel from inquiry to cash, monthly actuals, target and forecast](docs/images/today.png)

## The business problem

Sales lived in four places that didn't talk to each other: quotations in one system, sales orders and invoices in the ERP, receivables in a finance workbook, and follow-ups in people's heads and WhatsApp. Nobody could answer *"what happened to this quote?"* without asking three people. Collections and sales were run as separate conversations, so salesmen kept booking orders for customers who were already badly overdue. Management saw the month's numbers only after month-end.

## Who uses it

- **Salesmen (10+)**: my pipeline, my customers, what to chase today
- **Collectors / credit control**: overdue by customer, cheques (PDCs) in hand, the month's collection plan
- **Sales coordinators**: order status for customers
- **CEO / CFO**: invoiced vs target, forecast, overdue exposure, by person and segment

## Use case: how it works day to day

1. A salesman opens **My day**. The page shows quotes aging in negotiation, orders delivering late, and his customers that are overdue.
2. He clicks a customer to open **Customer 360**: every quote and its revisions, the orders those quotes became, the invoices raised against them, what's been paid, the cheques in hand, and the credit limit.
3. He logs the call. The promise and next follow-up date then show up for the collector too, and teammates can be @mentioned on the customer's internal thread.
4. One click opens WhatsApp with a pre-written follow-up from his own business number.
5. The CFO opens **Collections** and sees the month's plan by collector: what's due, what's covered by cheques, what still needs chasing, and the risk-weighted expected cash.

## What I built

- **One joined dataset**: quotes (revisions folded into the latest), sales orders, invoices, receipts, receivables, PDCs, budget and MRP stock, joined on enquiry/quote/SO keys into a single `data.json`, rebuilt nightly
- **Funnel**: Inquiry → Quoted → Negotiating → Order booked → Delivering → Fully invoiced, plus direct orders, with ageing on every card
- **Role-based views**: a salesman sees only his own customers; collectors and coordinators get their own lenses
- **Collaboration layer** in a shared document DB: call logs, promises, @mentions and a team-call feed
- **Forecast** for the month: invoiced so far + recent run-rate + open orders due + weighted open quotes
- **Collections model**: DSO (net, gross, countback), ageing buckets, collector targets vs receipts
- **Projects view**: which construction projects your orders feed, and who the consultant and main contractor are
- **"Ask the desk"**: natural-language questions answered by an LLM over the same data, with voice dictation

## Architecture

![Architecture](docs/images/architecture.png)

## How I delivered it (FDE approach)

- **Discovery**: shadowed salesmen and the credit controller. The real pain wasn't a missing report. It was the hand-offs between sales and collections.
- **Data access**: no API existed, so I built the join from BI-layer extracts and the finance team's own workbook. Totals were reconciled to the ERP before anyone saw the page ("Matches the ERP totals").
- **Shipped in slices**: pipeline first, then Customer 360, collections, then collaboration. Each slice went out once the users asking for it signed off.
- **Adoption**: wrote a how-to guide and short explainer videos, and ran role-specific walkthroughs. Kept the UI on vocabulary the sales team already used.

## Outcome

- One place to answer "where is this deal / order / payment?", instead of cross-checking three systems
- Sales and collections looking at the same customer at the same time, so orders for overdue customers get noticed before they ship
- Month-to-date invoicing vs target, with a forecast, visible every day instead of after month-end

## Screenshots

**Pipeline board**

![Pipeline board](docs/images/pipeline.png)

**Customers — quotes, orders, invoicing and money owed side by side**

![Customers — quotes, orders, invoicing and money owed side by side](docs/images/customers.png)

**Collections plan by collector**

![Collections plan by collector](docs/images/collect.png)

**Orders**

![Orders](docs/images/orders.png)

**Team**

![Team](docs/images/team.png)

**Stock**

![Stock](docs/images/stock.png)

## Tech stack

Vanilla JS single-page app · SVG charts · Python ETL · BI-layer extracts · shared document DB · LLM Q&A · WhatsApp deep links

## Run it

```bash
python -m http.server 8000
# open http://localhost:8000
```

## About the data

This tool was built for and used inside a mid-size manufacturer in the GCC. **Everything in this repository is demo data.** Companies, people, products, item codes and every figure are generated from scratch; none of it comes from the real business. The code is the real code that ran in production. It has a small shim (`demo-runtime.js`) that stands in for the hosted runtime it used (shared database, signed-in user, LLM and MCP calls), so it runs as a static page.

## Author

**Chitransh Meena** — Data Analyst working as a forward-deployed builder inside a manufacturing business: sitting with the people who run sales, the plant, procurement and finance, then shipping the tool that fixes their problem.

[GitHub](https://github.com/Chitransh1410) · [LinkedIn](https://www.linkedin.com/in/chitransh141) · [Portfolio](https://chitransh1410.github.io)
