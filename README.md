# ⚡ Radhe Electric Management System

A premium, modern desktop billing, motor rewinding, and customer ledger management application tailor-made for **Radhe Electric**. Designed to streamline business operations, simplify invoicing, handle credit ledger bookkeeping, and log motor repair lifecycle history with high-fidelity analytics.

---

## ✨ Features

### 📋 1. Simple Billing counter (Estimates)
- **Autocomplete Customer Search:** Instantly look up existing customer contracts by Name or Phone, preventing duplicate entries.
- **Fast-entry Scratchpad:** Add items with customizable description, quantity, and individual date markers per item.
- **Immediate PDF Generation:** Click and download localizable, sanitised invoices with clean layouts on the fly.
- **Auto Ledger Log:** All generated simple bills automatically link to the customer history database.

### 👥 2. Customer Ledger Bookkeeping
- **Credit Sheets:** Track total purchases, outstanding unpaid balances, and last visit updates per customer.
- **Integrated Actions:** Create simple bills pre-loaded with customer info directly from their registry profiles.
- **Receipt Detail Modal:** Click on the 👁️ (Eye) icon to view an invoice's items, tax breakdown, and downpayment logs.
- **PDF Reprints & Deletion:** Download PDF copies or delete incorrect bills directly inside the ledger views, auto-updating inventory and outstanding dues.

### 🛠️ 3. Motor Rewinding & Repairs
- **Repair Tickets:** Easily track, search, and update client motor wiring tickets (Job IDs, client specifications, status logs).
- **Payment Collection:** Collect partial or down payments directly linked to customer balances.

### 💰 4. Sales Audit Ledger & Settings
- **Security Audit Logs:** Tracks admin actions, deletes, edits, payouts, and modifications inside the database.
- **Dynamic Invoices:** Customize prefixes, company headers, and footers directly from settings.

---

## 🛠️ Technology Stack

- **Frontend:** React, TailwindCSS, Lucide Icons, Vite
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB Atlas (Cloud database)
- **PDF Output:** jsPDF engine with Gujarati characters sanitization checks.

---

## 🚀 Getting Started

### 📋 Prerequisites
- Node.js (v16+)
- MongoDB connection URI

### 🔧 Environment Variables Setup
Create a file named `.env` inside the `backend` folder:
```env
PORT=5000
MONGODB_URI=mongodb+srv://harshal:GeeTA123@cluster-final.7vfzdkn.mongodb.net/finalMernDB?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret_key_here
```

### 💻 Installation & Running locally

#### Step 1: Start Backend server
```bash
cd backend
npm install
npm run dev
```

#### Step 2: Start Frontend server
```bash
cd frontend
npm install
npm run dev
```
The application will be available at `http://localhost:3000`.

---

## 🗃️ Folder Structure
```text
radhe-electric/
├── backend/
│   ├── config/         # MongoDB connection config
│   ├── middleware/     # Auth checks
│   ├── models/         # Database collections structure (Bill, Customer, Repair...)
│   ├── routes/         # REST API router endpoints
│   ├── server.js       # Main server entrypoint
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/ # Shared layout panels
│   │   ├── contexts/   # User session & invoice settings
│   │   ├── pages/      # Views (SimpleBilling, Customers, History...)
│   └── vite.config.js
└── README.md
```

---

## 🛡️ License
Licensed under the personal workspace of Radhe Electric.
