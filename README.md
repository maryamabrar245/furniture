# MAISONÉ — Architectural Furniture & Objects

A full-stack luxury furniture e-commerce application crafted with React, TypeScript, Tailwind CSS, Framer Motion, Three.js, Express, Gemini Interactions API, and Firebase (Firestore & Authentication).

## Key Features

- **Editorial Luxury Storefront**: Warm ivory (`#F7F4EF`) and charcoal (`#181715`) design system with brushed bronze accents (`#9A744B`), `Cormorant Garamond` serif display typography, and `Plus Jakarta Sans` UI prose.
- **24-Piece Architectural Catalogue**: Sofas & Sectionals, Chairs & Loungers, Tables & Consoles, Lighting, Bedroom, and Objects & Decor with dimensions, materials, finish swatches, and stock tracking.
- **Interactive 3D Product Studio (Three.js)**: Real-time procedural PBR 3D models (`RoomEnvironment`, ACES Filmic tone mapping, live material finish switching, camera angle presets, mesh inspection, and software-WebGL protection).
- **AI Room Stylist (`/room-assistant`)**: Server-side `@google/genai` Interactions API endpoint (`POST /api/room-assistant`) recommending curated ensembles by room type, aesthetic, and budget—plus a clearly labelled working Demo Mode when `GEMINI_API_KEY` is not configured.
- **Full E-Commerce Flow**: Persistent shopping bag, slide-over cart drawer, Firestore coupon validation (`MAISONE10`, `ATELIER15`, `WELCOME5`), side-by-side product comparison, wishlist sync, Stripe Test Mode checkout (`POST /api/checkout/payment-intent`), and order confirmation receipts.
- **Client Portal & Protected Admin Dashboard (`/admin`)**: Google Authentication, saved delivery addresses, order history, verified product reviews, and administrator console for inventory CRUD, category management, order fulfillment updates, customer directory, and analytics.

## Local Installation

```bash
npm install
npm run dev
```

The Express + Vite server runs on `http://localhost:3000`.

## Production Build

```bash
npm run build
npm start
```

## Environment Variables

See `.env.example`:
- `GEMINI_API_KEY` — Optional Gemini API key for live AI Room Stylist curation.
- `STRIPE_SECRET_KEY` — Optional Stripe test secret key (`sk_test_...`) for live Stripe Test PaymentIntents.
- `APP_URL` — Public service URL.

## Database & Security Rules

Firestore data structures and security policies are defined in `firebase-blueprint.json`, `security_spec.md`, and `firestore.rules`.
