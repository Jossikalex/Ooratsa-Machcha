<div align="center">
  <img src="public/images/logo.svg" width="80" height="80" alt="Ella Kitchen Café logo" />
  <h1>Ella Kitchen Café</h1>
  <p>A café ordering and management platform for Addis Ababa.</p>
  <p>Built with Next.js, TypeScript, Tailwind CSS, and Supabase.</p>
</div>

---

## Overview

Ella Kitchen Café brings menu browsing, ordering, and café operations into one web application. Customers can order as guests or with an account. Administrators manage the café’s menu and reports, while managers follow orders and handle customer complaints.

## Features

### Customers

- Browse dishes by category and search the menu
- View dish details, ratings, and reviews
- Add items to a cart that persists in the browser
- Place dine-in and takeaway orders
- Select cash, CBE Birr, or Telebirr as the payment method
- Track order status, including guest orders through a tracking link
- Manage account details, submit reviews, and raise complaints

### Administrators

- View order and sales summaries
- Manage categories, dishes, prices, and availability
- Review orders and record payment status
- Moderate reviews and manage user roles
- View reports and export sales data as CSV

### Managers

- View daily and monthly sales summaries
- Follow orders through the café’s service workflow
- Respond to and update customer complaints

## Technology

| Area | Technology |
| --- | --- |
| Web application | Next.js 14, React 18, TypeScript |
| Styling | Tailwind CSS 3, shared CSS design tokens |
| Database | Supabase PostgreSQL |
| Accounts | Supabase Auth |
| Images | Supabase Storage and bundled menu photos |
| Live updates | Supabase Realtime |
| Email notifications | Optional Resend integration |

## Getting started

### Prerequisites

- Node.js 20 or later
- npm
- A Supabase project

### 1. Install dependencies

Clone this repository, then open its folder in your terminal.

```bash
npm ci
```

### 2. Configure the environment

Copy `.env.example` to `.env.local`.

On Windows PowerShell

```powershell
Copy-Item .env.example .env.local
```

On macOS or Linux

```bash
cp .env.example .env.local
```

Fill in the values for your Supabase project.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Optional email settings are `RESEND_API_KEY` and `EMAIL_FROM`. Leave them empty if email delivery is not needed.

### 3. Initialize the database

In the Supabase SQL Editor, run [supabase/schema.sql](supabase/schema.sql) for a new project. Then run [supabase/seed.sql](supabase/seed.sql) to add the sample menu.

The seed file updates matching sample records when run again. Review it before using it with an existing menu.

### 4. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If that port is already in use, open the URL printed by Next.js in the terminal.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Café homepage |
| `/menu` | Menu and category browsing |
| `/menu/[id]` | Dish details |
| `/cart` | Shopping cart |
| `/checkout` | Place an order |
| `/orders` | Order history and tracking |
| `/account` | Customer account |
| `/staff` | Staff sign in |
| `/admin` | Administration dashboard |
| `/manager` | Manager workspace |
| `/contact` | Café contact information |

## Project structure

```text
src/
  app/                 Pages, layouts, and API routes
  components/          Shared interface components
  lib/
    supabase/          Supabase client setup
    cart-context.tsx   Cart state and persistence
    roles.ts           Role labels and destinations
    types.ts           Shared TypeScript types
    utils.ts           Formatting and display helpers
public/
  images/              Logo and menu photography
supabase/
  schema.sql           Database definition
  seed.sql             Sample menu data
DESIGN.md              Design direction and shared styles
```

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run the Next.js linter |

## Design

The interface uses warm paper tones, deep wine accents, serif headings, and café photography. Shared styles live in [src/app/globals.css](src/app/globals.css) and [tailwind.config.ts](tailwind.config.ts). See [DESIGN.md](DESIGN.md) for the design direction.

## Deployment

The application can be hosted on Vercel or another Node.js host. Configure the environment values for the deployment and set `NEXT_PUBLIC_SITE_URL` to the deployed origin. Build with `npm run build`.

## Contributing

Issues and pull requests are welcome. Describe the change and include screenshots for interface updates when useful.
