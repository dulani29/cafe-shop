# ☕ Cafe Shop – Online Coffee Shop Ordering System

A modern full-stack online coffee shop ordering platform that allows customers to explore drinks, customize orders, make payments, and receive digital receipts.

The platform also includes an admin dashboard that enables the shop owner to manage orders, products, customer reviews, messages, and sales reports.

Prices are displayed in Sri Lankan Rupees (LKR).

## 🔗 Project Links

| Resource | Link |
|---|---|
| GitHub Repository | [Cafe Shop – Source Code](https://github.com/dulani29/cafe-shop) |
| Figma Design | [Cafe Shop – UI/UX Design](https://www.figma.com/design/uTuFXmuFaRy4VAubAlbKGf/Cafe_Shop_updated?node-id=0-1) |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Database Hosting | Neon |

## ✨ Features

### 🛍️ Customer Features

- User registration and login with email and password.
- Optional Google Sign-In integration.
- Browse available coffee and drinks.
- Customize drinks by size, sugar level, and milk preference.
- Shopping cart and checkout.
- Online payments through PayHere or demo mode.
- Downloadable PDF payment receipts.
- Order history and order progress tracking.
- One-click order reordering.
- Loyalty rewards – one free drink for every 10 paid drinks.
- Customer reviews and ratings.
- Contact form for customer inquiries.
- Customer profile management.
- Shop location displayed on a map.

### ⚙️ Admin Dashboard

- View and manage customer orders.
- Update order statuses to Preparing or Ready.
- Add, edit, and delete drinks.
- Manage product prices and photos.
- Read customer messages.
- Hide or show customer reviews.
- Generate sales reports by date range.
- Export sales reports as PDF and CSV.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| PDF Generation | jsPDF |
| Backend | Node.js 20+, Express.js |
| Database | PostgreSQL |
| Authentication | JWT, bcrypt |
| Google Authentication | Google Identity |
| Payment Gateway | PayHere |
| UI/UX Design | Figma |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Database Hosting | Neon |

## 📁 Project Structure

```text
cafe-shop/
│
├── backend/
│   ├── server.js
│   ├── admin.js
│   ├── payments.js
│   ├── extra.js
│   ├── schema.sql
│   ├── make-admin.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── index.html
│   ├── config.js
│   ├── app.js
│   ├── pages.js
│   ├── home.js
│   ├── extras.js
│   ├── admin-page.js
│   ├── features.js
│   ├── design.js
│   └── style.css
│
└── README.md
```

## 🚀 Getting Started

### Prerequisites

Make sure you have installed:

- [Node.js 20+](https://nodejs.org/)
- [Postgres.app](https://postgresapp.com/)
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/dulani29/cafe-shop.git
cd cafe-shop
```

### 2. Create the PostgreSQL Database

Make sure Postgres.app is running.

```bash
/Applications/Postgres.app/Contents/Versions/latest/bin/createdb cafe
```

### 3. Configure the Backend

```bash
cd backend
cp .env.example .env
```

Open the `.env` file and configure the required environment variables.

At minimum, configure:

```env
DATABASE_URL=
JWT_SECRET=
CORS_ORIGIN=
```

Generate a secure JWT secret using:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Install Dependencies and Start the Backend

```bash
npm install
npm run dev
```

The backend runs at:

```text
http://localhost:3000
```

### 5. Start the Frontend

Open a second terminal from the project root:

```bash
cd frontend
npx serve -l 5500
```

### 6. Open the Application

Visit:

http://localhost:5500

The database tables and four starter drinks are created automatically on the first run.

## 👑 Admin Access

To make yourself the shop administrator:

1. Register an account on the website.
2. Open the backend directory.
3. Run the following command:

```bash
npm run make-admin -- you@example.com
```

Replace `you@example.com` with your registered email address.

Refresh the website to access the Admin dashboard.

## ⚙️ Configuration

### Backend – `backend/.env`

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Secret used to sign authentication tokens |
| `CORS_ORIGIN` | Yes | Exact frontend URL |
| `PORT` | No | Defaults to 3000 |
| `GOOGLE_CLIENT_ID` | No | Google Sign-In client ID |
| `PAYMENT_MODE` | No | `demo`, `sandbox`, or `live` |
| `PAYHERE_MERCHANT_ID` | PayHere | PayHere merchant ID |
| `PAYHERE_SECRET` | PayHere | PayHere merchant secret |
| `PUBLIC_API_URL` | PayHere | Public backend URL |

### Frontend – `frontend/config.js`

| Setting | Description |
|---|---|
| `API_URL` | Backend API address |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `SHOP_ADDRESS` | Shop location used in the map and sales report |

**Security:** The frontend configuration is public. Never store passwords, API secrets, or private credentials in `config.js`.

## 💳 Payment Integration

The application supports three payment modes.

| Payment Mode | Description |
|---|---|
| Demo | Tests checkout and receipt functionality without real transactions |
| Sandbox | Uses PayHere's test payment environment |
| Live | Processes real customer payments |

Configure the payment mode in the backend `.env` file:

```env
PAYMENT_MODE=demo
PAYHERE_MERCHANT_ID=
PAYHERE_SECRET=
PUBLIC_API_URL=
```

### PayHere Payment Notifications

PayHere confirms payments through:

```text
/api/payhere/notify
```

The notification endpoint must be publicly accessible through a deployed backend or public tunnel.

> **Important:** Demo mode allows customers to mark their own orders as paid. Switch to an appropriately configured PayHere payment mode before accepting real customer payments.

## 🔑 Google Sign-In

Google authentication is optional.

To enable it:

1. Create a Google OAuth Web Client ID.
2. Add your website URL as an authorised JavaScript origin.
3. Configure `GOOGLE_CLIENT_ID` in `backend/.env`.
4. Add the same client ID to `frontend/config.js`.

## 🎨 UI/UX Design – Figma

The Cafe Shop interface was designed using Figma, featuring a modern coffee shop aesthetic and an intuitive user experience.

**☕ Figma Design File:**

[View Cafe Shop – Figma Design](https://www.figma.com/design/uTuFXmuFaRy4VAubAlbKGf/Cafe_Shop_updated?node-id=0-1)

### Design Highlights

- Modern coffee shop landing page.
- Customer login and registration screens.
- Clean and intuitive navigation.
- Product and drink presentation.
- Desktop-focused 1440px layout.
- Consistent typography, colors, and visual elements.

**Note:** The Figma file contains the UI/UX design. The complete website source code and backend implementation are maintained separately in this GitHub repository.

The design implementation is also available in:

```text
frontend/design.js
```

The current `index.html` does not load `design.js`; the active website uses the other frontend scripts.

## 🌐 Deployment

The application can be deployed using the following architecture:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Neon PostgreSQL |

### 1. Database – Neon

1. Create a PostgreSQL project on [Neon](https://neon.com/).
2. Create or select your database.
3. Copy the PostgreSQL connection string.
4. Add it to the Render backend environment variables as `DATABASE_URL`.
5. Ensure the database connection uses the appropriate SSL configuration.

### 2. Backend – Render

Deploy the backend using [Render](https://render.com/).

| Setting | Value |
|---|---|
| Root Directory | `backend` |
| Build Command | `npm install` |
| Start Command | `npm start` |

Add the required environment variables from `.env.example`, excluding `PORT`.

Set `CORS_ORIGIN` to your deployed Vercel frontend URL.

### 3. Frontend – Vercel

Deploy the frontend using [Vercel](https://vercel.com/).

1. Import the GitHub repository.
2. Set the Root Directory to `frontend`.
3. Configure the project as a static site with no build command if no build step is required.
4. Deploy the application.
5. Update `frontend/config.js` with your deployed Render backend URL.
6. Redeploy the frontend.

### 4. Verify Deployment

Check the backend health endpoint:

```text
https://YOUR-RENDER-URL/health
```

A successful response should look like:

```json
{
  "ok": true
}
```

This indicates that the backend can reach the database.

## 🔄 Rollback and Recovery

If a deployment introduces an issue:

- **Vercel:** Redeploy an older successful deployment.
- **Render:** Roll back to an earlier deployment.
- **Git:** Revert problematic commits using `git revert`.
- **Database:** Restore backups or apply appropriate migration rollback procedures.

Application rollbacks do not automatically reverse database changes.

## 🔒 Security and Production Checklist

Before launching the website for real customers:

- [ ] Connect an email service for password reset emails.
- [ ] Switch `PAYMENT_MODE` away from `demo`.
- [ ] Configure and test PayHere payments.
- [ ] Replace placeholder product prices.
- [ ] Add actual team names and photos.
- [ ] Configure `SHOP_ADDRESS`.
- [ ] Review the Privacy Policy and Terms and Conditions.
- [ ] Remove sample reviews from `home.js`.
- [ ] Verify production environment variables.
- [ ] Test customer and admin workflows.
- [ ] Ensure `.env` is excluded from Git.

## ⚠️ Known Limitations

- Password reset links are currently printed in backend logs.
- Demo payment mode allows customers to mark their own orders as paid.
- An unpaid order that used a free drink keeps that reward.
- Sign-in and contact requests are limited to 30 per IP address every 15 minutes.
- Request rate-limit counts reset when the server restarts.
- Automated tests are not currently available.

## 📜 License

This project is licensed under the MIT License.

See the [LICENSE](LICENSE) file for details.

---