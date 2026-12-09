# 📚 BOOKLOOP — Community-Powered Book Exchange & Marketplace

> *"One book. Many readers. Endless stories."*

<p align="center">
  <a href="https://bookloop-ndkp.onrender.com/">
    <strong>🚀 LIVE DEMO — EXPLORE BOOKLOOP</strong>
  </a>
</p>

<p align="center">
  A community-powered platform bringing readers together through book exchanges, second-hand book sales and a shared love of reading.
</p>

---

## 🌿 About the Project

BOOKLOOP is a full-stack web application designed to bring book lovers together.

It allows readers to discover books, exchange pre-loved copies with other readers, and purchase second-hand books directly from the community.

The idea behind BOOKLOOP is simple: books deserve to be read more than once, and a great story should never have to end with just one reader.

### ❤️ Why I Built BOOKLOOP

Reading has always been one of my favourite hobbies. I genuinely love books, and reading is part of my everyday routine. I make time to read for at least 15 minutes every day.

BOOKLOOP started as a personal project inspired by that love of reading. I wanted to build something that reflected the atmosphere of a book-loving community — somewhere readers could connect, discover new stories and give their pre-loved books another life.

I spent considerable time thinking about the idea, the functionality and the overall visual experience. I wanted the colours, layout and design to create a warm, welcoming atmosphere that would feel familiar to people who love reading.

This project means a lot to me because it brings together two things I enjoy: reading books and building technology.

It may be a personal project rather than a production-scale commercial platform, but I am genuinely proud of what I have created, how much I have learned along the way and the fact that I turned an idea into a working full-stack application.

---

## ✨ Core Features

### 📖 Book Discovery & Exploration
- Search for books by title, author, ISBN, genre or keywords.
- Filter by location, book condition, exchange availability, purchase availability and maximum price.
- Compare multiple copies of the same book listed by different readers.
- Explore recently added books, popular reads and different genres.

### 🔄 Book Exchange
- Propose an exchange by offering a book from your own bookshelf.
- Allow both readers to confirm an exchange.
- Track exchange progress and shipping status.
- Mark completed exchanges.

### 🛍️ Second-Hand Marketplace
- List books for sale.
- View transparent book-price and shipping breakdowns.
- Use the application's simulated payment workflow.
- Track order statuses from pending through completion or cancellation.

### 💬 Community & Communication
- Private messaging between authenticated readers.
- Notifications related to exchanges, orders and wishlist matches.
- Reader profiles and community interactions.

### 📚 Personal Dashboard & Wishlist
- Maintain a personal bookshelf.
- Save books to a wishlist.
- Manage active and completed transactions.
- Update reader profile information.
- Receive availability notifications for desired books.

### ⭐ Reviews, Trust & Administration
- Submit ratings and reviews after transactions.
- Report listings and users.
- Access an administration panel.
- Moderate listings and users.
- Monitor reports and transactions.

---

## 🛠️ Technology Stack

### Frontend
- **React 19** — Component-based user interface.
- **TypeScript** — Type-safe application development.
- **Tailwind CSS v4** — Styling and responsive layouts.
- **Lucide React** — Interface icons.
- **Motion** — Animations and interactive transitions.
- **Vite** — Development and frontend build tooling.

### Backend
- **Node.js** — JavaScript runtime.
- **Express.js 4** — Backend framework and API routing.
- **TypeScript** — Server-side application logic.
- **REST APIs** — Communication between the frontend and backend.
- **dotenv** — Environment configuration.

### Data Management
- **JSON File Persistence** — Local application data storage.
- **PostgreSQL** — Relational database schema design.
- **SQL** — Database structure and table definitions.

### Security
- Password hashing using Node.js `crypto.scryptSync`.
- Random salts for password security.
- HMAC-SHA256 signed authentication tokens.
- Bearer-token authentication.
- Input and image validation.
- Protected backend routes.

### Development Tools
- Git
- GitHub
- npm
- Vite
- TypeScript Compiler

---

## 🏗️ Application Architecture

BOOKLOOP follows a full-stack architecture with a React frontend communicating with an Express backend through REST API endpoints.

```text
              BOOKLOOP
                  |
          React + TypeScript
                  |
             REST APIs
                  |
          Node.js + Express
                  |
          Application Logic
                  |
          JSON File Storage
                  |
       Local Application Data
```

The project also includes a PostgreSQL relational schema reference in `db/schema.sql`, designed to support a future database migration.

---

## 🗄️ Database Design

The project includes a PostgreSQL schema reference containing 13 relational tables:

1. Users
2. Genres
3. Books
4. Book Listings
5. Wishlists
6. Exchange Requests
7. Purchase Orders
8. Payments
9. Shipping Details
10. Messages
11. Reviews
12. Notifications
13. Reports

**Current implementation:** The running application uses atomic JSON file persistence through `server/store.ts`, with data stored locally in `data/bookloop-db.json`.

PostgreSQL integration is a planned improvement rather than an active database connection.

---

## 🔐 Security Implementation

Security is an important part of BOOKLOOP.

The application includes:

- Password hashing using `crypto.scryptSync`.
- Random salts for password protection.
- HMAC-SHA256 signed authentication tokens.
- Bearer-token verification for authenticated requests.
- Authentication tokens stored in client-side memory rather than `localStorage`.
- Image MIME-type and size validation.
- File-path boundary validation for uploaded images.

---

## 🚀 Live Demo

Try the application:

### [📚 Open BOOKLOOP](https://bookloop-ndkp.onrender.com/)

**Note:** BOOKLOOP is hosted using Render's free web service. The service may sleep after inactivity, so the first visit can take a little longer to load. The current implementation uses local JSON storage, which is not guaranteed to persist across hosting restarts.

---

## 💻 Run BOOKLOOP Locally

### Prerequisites

- Node.js
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/MansiC7/Bookloop.git
```

### 2. Navigate into the project

```bash
cd Bookloop
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file if you need to configure optional application settings.

Refer to `.env.example` for the available configuration options.

Never commit real secrets, passwords or API keys to GitHub.

### 5. Start the development server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## 🧪 Demo Reader Accounts

For exploring the application, the project includes seeded demonstration accounts:

| Email | Password |
|---|---|
| maya@bookloop.community | ReaderLoop2026! |
| hannah@bookloop.community | ReaderLoop2026! |

These are demonstration credentials, not real user accounts. Avoid using them for sensitive information.

---

## 📦 Build

To generate the production frontend build:

```bash
npm run build
```

To run the application using the production start command:

```bash
npm start
```

---

## 🔮 Future Improvements

BOOKLOOP is an evolving project. Some improvements I would like to explore include:

- Integrating a hosted PostgreSQL database.
- Implementing persistent cloud image storage.
- Integrating a production-ready payment provider.
- Improving the shipping and order-management workflow.
- Implementing email-based password recovery.
- Expanding automated testing.
- Improving deployment and production monitoring.
- Adding more community features for readers.

---

## 👩‍💻 Author

**Mansi Chavan**

MSc Cloud Computing Graduate | Aspiring Cloud & Software Engineer

- GitHub: [MansiC7](https://github.com/MansiC7)
- Project Repository: [BOOKLOOP](https://github.com/MansiC7/Bookloop)
- Live Application: [Try BOOKLOOP](https://bookloop-ndkp.onrender.com/)

---

<p align="center">
  <strong>Made with ❤️ and a love for books.</strong>
  <br>
  <em>One book. Many readers. Endless stories.</em>
</p>
