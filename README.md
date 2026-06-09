# Bibliotheca — MongoDB Library Book Catalog

A full-stack **Library Book Catalog & Management System** built with **MongoDB + Mongoose**, **Node.js/Express REST API**, and **React 18** frontend.

---

## 🗄 MongoDB Features Used

| Feature | Where Used |
|---|---|
| **Mongoose Schemas** | Book, Member, Borrow — with validation, virtuals, pre-save hooks |
| **Text Index** | Full-text search on title, author, description, tags |
| **Compound Indexes** | genre, status, rating, publishedYear — for fast filtering |
| **$group Aggregation** | Genre breakdown, status counts on dashboard |
| **$sort + $limit** | Top rated, most borrowed lists |
| **$text + $search** | MongoDB Atlas-compatible full-text search |
| **Nested Documents** | `location: { shelf, row, section }` |
| **Populated References** | Borrow → Book, Borrow → Member via `.populate()` |
| **Sparse Unique Index** | ISBN field (optional but unique when present) |
| **Pre-save Middleware** | Auto-sync status ↔ availableCopies; auto-generate membershipId |
| **Virtual Fields** | `isAvailable`, `isOverdue` computed properties |
| **Pagination** | `.skip().limit()` with total count for all listing endpoints |

---

## 🚀 Quick Start

### Step 1 — Start MongoDB

**Option A: Docker (recommended)**
```bash
docker run -d --name mongodb -p 27017:27017 mongo:7
```

**Option B: MongoDB Atlas (cloud)**
1. Create free cluster at https://cloud.mongodb.com
2. Get connection string
3. Update `backend/.env`: `MONGODB_URI=mongodb+srv://...`

**Option C: Local install**
```bash
# macOS
brew install mongodb-community && brew services start mongodb-community
```

### Step 2 — Install Dependencies
```bash
npm run install:all
```

### Step 3 — Seed the Database
```bash
npm run seed
```
Seeds: **25 books** · **10 members** · **8 borrow records**

### Step 4 — Run the App
```bash
npm run dev
```
- Frontend → **http://localhost:3000**
- Backend  → **http://localhost:5000**

---

## 📁 Project Structure

```
mongodb-library/
├── backend/
│   ├── config/
│   │   └── db.js              # Mongoose connection
│   ├── models/
│   │   ├── Book.js            # Full schema + indexes + virtuals
│   │   ├── Member.js          # Member schema + auto membership ID
│   │   └── Borrow.js          # Borrow schema + overdue/fine logic
│   ├── routes/
│   │   ├── books.js           # GET/POST/PUT/DELETE + stats + search + rating
│   │   ├── members.js         # Full CRUD + populated borrow history
│   │   └── borrows.js         # Checkout, return, renew
│   ├── seed.js                # 25 books + 10 members + 8 borrows
│   ├── server.js              # Express app
│   └── package.json
│
├── frontend/
│   └── src/
│       ├── components/layout/
│       │   └── Topbar.js          # Navigation header
│       ├── hooks/
│       │   └── useAsync.js        # Generic data fetching hook
│       ├── services/
│       │   └── api.js             # All axios API calls
│       ├── pages/
│       │   ├── Dashboard.js       # Stats + genre chart + top lists
│       │   ├── Books.js           # Grid/list catalog with search/filter
│       │   ├── BookDetail.js      # Single book + rating widget
│       │   ├── BookForm.js        # Create/edit with cover picker
│       │   ├── Members.js         # Members CRUD table
│       │   └── Borrows.js         # Circulation — checkout/return/renew
│       ├── styles/globals.css     # Ink & parchment design system
│       └── App.js
│
├── package.json               # Run both services
└── README.md
```

---

## 🔌 API Reference

### Books
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/books?q=&genre=&status=&sort=&page=&limit=` | List with full-text search, filters, pagination |
| GET    | `/api/books/stats` | Dashboard aggregations ($group, $sort) |
| GET    | `/api/books/:id` | Single book |
| POST   | `/api/books` | Create book |
| PUT    | `/api/books/:id` | Update book |
| DELETE | `/api/books/:id` | Delete book |
| POST   | `/api/books/:id/rate` | Submit star rating |

### Members
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/members?q=&status=&type=` | List with search/filter |
| GET    | `/api/members/:id` | Member + recent borrows |
| POST   | `/api/members` | Create member |
| PUT    | `/api/members/:id` | Update member |
| DELETE | `/api/members/:id` | Delete member |

### Circulation
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/borrows?status=` | All borrow records |
| POST   | `/api/borrows` | Check out a book |
| PATCH  | `/api/borrows/:id/return` | Return a book |
| PATCH  | `/api/borrows/:id/renew` | Renew (extend by 14 days, max 2 renewals) |

---

## 📊 Pages

| Page | Route | Features |
|---|---|---|
| **Dashboard** | `/` | Stats cards, genre bar chart (MongoDB $group), top rated, most borrowed |
| **Catalog** | `/books` | Grid/list toggle, full-text search, genre chips, sort, pagination |
| **Book Detail** | `/books/:id` | Info, availability, interactive 5-star rating |
| **Add/Edit Book** | `/books/new`, `/books/:id/edit` | Full form with cover color + emoji picker |
| **Members** | `/members` | CRUD table, membership type filter, tier badges |
| **Circulation** | `/borrows` | Checkout modal, return, renew, overdue alerts with fines |
