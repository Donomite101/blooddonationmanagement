# Blood Donation Management System

A full-stack Blood Donation & Inventory Management System built with **React**, **Express.js**, and **SQLite (`sql.js`)**, featuring an Apple-inspired clean white UI, Iconsax icons, animated cold-chain blood bag visualizations, FIFO compatible unit dispatch, and dynamic SQL persistence.

## Features

- **Live Blood Inventory Showcase**: Interactive glossy blood bags with slow liquid-fill animations across all 8 ABO/Rh blood groups (`O-` to `AB+`) and 4 components (`Whole Blood`, `Packed RBC`, `Platelets`, `Fresh Frozen Plasma`).
- **Donors Directory**: Register, edit, search, filter by blood group/eligibility, export CSV, view donation history, and record donations directly into inventory.
- **Blood Availability & FIFO Expiry**: Unit-level cold-storage tracking (`Available`, `Reserved`, `Issued`, `Quarantine`, `Expired`) with automatic shelf-life expiration.
- **Hospital Requests & Auto-Dispatch**: Log patient/hospital requests with clinical urgency and auto-match/dispatch compatible blood units in FIFO order.
- **Compatibility & Donor Finder**: Interactive ABO/Rh crossmatch lookup showing compatible donor groups, matching inventory bags, and eligible donors with contact numbers.
- **Operations Settings & Activity Timeline**: SQL-persisted facility name, active coordinator, stock thresholds, donor cooldown days, and chronological audit log.

## Getting Started

```bash
# Install backend and frontend dependencies
npm --prefix server install
npm --prefix client install

# Build the React frontend
npm run build

# Start the server (serves API + UI at http://localhost:4000)
npm start
```

### Development Mode

Run the API and Vite dev server in separate terminals:

```bash
npm run server
npm run client
```
