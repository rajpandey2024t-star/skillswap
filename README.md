# SkillSwap — Peer-to-Peer Skill Exchange Platform

**Student Roll No:** `0079`

SkillSwap is a responsive Single Page Application (SPA) where students exchange skills using **time-based credits** instead of money (`1 hour of teaching = 1 hour of learning credits`). All application state is persisted locally in `localStorage` with zero backend or paid API dependencies.

---

## Tech Stack

- **HTML5** (`index.html`) — Sticky header, 4-tab navigation, SaaS landing banner, booking & reset modals, and QA diagnostics view
- **CSS3** (`style.css`) — Indigo/Slate modern SaaS design system, desktop/tablet/mobile (`< 640px`) responsive grids, mobile bottom tab bar, and stacked mobile cards
- **Vanilla JavaScript (ES6+)** (`script.js`) — Centralized state (`members`, `offers`, `bookings`, `ledger`, `ratings`), validation rules, ledger-derived balance math, and 19-point QA suite
- **Persistence:** Browser `localStorage` (`skillswap_central_state_v1`, `skillswap_active_member_v1`)
- **Icons:** Lucide Icons (`https://unpkg.com/lucide@latest`)
- **Deployment Config:** `netlify.toml` and `_redirects`

---

## Project Structure

```text
skillswap/
├── index.html     # Top bar, 4-tab dashboard, SaaS hero, modals, QA view
├── style.css      # Responsive SaaS CSS3 design system
├── script.js      # Centralized state, business rules, ledger math, UI renderer
├── README.md      # Documentation, usage guide, and deployment instructions
├── netlify.toml   # Netlify static publish, SPA redirect, and HTTP headers
└── _redirects     # Netlify fallback SPA routing rule
```

---

## Key Features

1. **Persistent Header & Demo Member Switcher**
   - Sticky top bar displaying the SkillSwap logo, Roll No `0079`, member switcher (`Aarav Sharma`, `Priya Verma`, `Rahul Mehta`, `Ananya Singh`), live credit balance pill, and Reset button.
   - Every member starts with **10 credits**. Switching members updates the entire dashboard without overwriting shared state.
2. **Skill Marketplace & Booking Flow Modal**
   - 14 realistic skill offers across 8 categories (`Programming`, `Web Development`, `Design`, `Communication`, `Mathematics`, `Marketing`, `Business`, `Languages`), 3 skill levels (`Beginner`, `Intermediate`, `Advanced`), 30/60-minute durations, and 1–5 credit costs.
   - Search (`"Search by skill or mentor"`), Category/Level filters, Cost/Rating sorting, `"Showing X of Y offers"`, `"Your offer"` labels, and `"Fully Booked"` badges.
   - Booking modal with date-grouped slots, disabled `"Past"` and `"Booked"` slots, live balance preview (`10 → 7 credits`), exact inline validation messages, and confirmation screen with booking ID.
3. **Ledger-Derived Credit Wallet**
   - Balance is always computed dynamically as:
     ```js
     balance = 10 + sum(all ledger entries for that member)
     ```
   - Displays Current Balance, Starting Credits (`10`), Net Change, Total Earned, Total Spent, signed ledger rows (`Booking`, `Refund`, `Earning`), and live `verifyLedgerReconciliation()`.
4. **My Sessions, Refunds & Ratings**
   - Status-filtered tabs (`All`, `Booked`, `Completed`, `Cancelled`), monospace booking IDs, relative timestamps (`in 5 hours`, `2 days ago`), and `< 2h` `"Starting soon"` badges.
   - Cancelling **≥ 2 hours** before start refunds **100%**; cancelling **< 2 hours** before start refunds **`Math.floor(creditCost * 0.5)` (50% floored)** and releases the slot.
   - Completed sessions accept one 1–5 star rating and update the offer's average rating.
5. **Mentor Desk**
   - Validated Create Offer form with dynamic future time slots (`Add slot` / `Remove`) and submit disabled until at least one slot exists.
   - Bookings table sorted by start time (`Mark Completed` disabled until start time passes; cancelled sessions show no action). Mentor credits are awarded only upon completion.
6. **Reset Demo & Built-in QA Verification**
   - **Reset** restores all 4 demo members to 10 credits, restores original offers/slots, and clears bookings, ledger entries, and ratings.
   - **QA Verification (19 Checks)** in the footer executes all 19 business rule assertions in an isolated snapshot without modifying saved data.

---

## Local Setup

1. Navigate to the `skillswap` directory:
   ```bash
   cd skillswap
   ```
2. Start a local static server:
   ```bash
   python3 -m http.server 4173 --bind 127.0.0.1
   ```
3. Open `http://127.0.0.1:4173/` in your browser.

---

## Usage Guide

1. **Switch Members:** Select `Aarav Sharma`, `Priya Verma`, `Rahul Mehta`, or `Ananya Singh` from the header dropdown.
2. **Book a Session:** Filter/search in **Marketplace**, click **Book**, choose a time slot in the modal, check the `current → after` balance preview, and confirm.
3. **Inspect Wallet:** Open **Wallet** to view signed `Booking`, `Refund`, and `Earning` entries and confirm `Balance = 10 + all ledger entries`.
4. **Manage Sessions:** Open **My Sessions** to cancel bookings (with live 100% or 50% refund preview) or rate completed sessions (1–5 stars).
5. **Mentor Workflow:** Open **Mentor Desk** to publish new offers with future slots and mark bookings **Completed** once their start time has passed.
6. **Run QA Checks / Reset:** Click **QA Verification (19 Checks)** in the footer to verify all 19 rules live, or click **Reset** in the header to restore the initial state.

---

## Deploying to Netlify

The project includes `netlify.toml` (`publish = "."`, SPA redirect, security headers) and `_redirects`.

### Option A: Netlify Drop (No CLI Required)
1. Open [https://app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag and drop the `skillswap` folder (or extract `skillswap.zip` and drop the folder).
3. Netlify will publish the static site immediately with zero build step.

### Option B: Netlify CLI
1. Install Netlify CLI if needed:
   ```bash
   npm install -g netlify-cli
   ```
2. Log in and deploy from inside `skillswap/`:
   ```bash
   netlify login
   netlify deploy --prod --dir .
   ```

### Option C: GitHub + Netlify
1. Push the `skillswap/` contents to a GitHub repository.
2. In Netlify, choose **Add new site → Import an existing project**.
3. Leave **Build command** empty and set **Publish directory** to `.` (automatically picked up from `netlify.toml`), then click **Deploy site**.
