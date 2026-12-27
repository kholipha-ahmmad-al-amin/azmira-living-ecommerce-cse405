# Azmira Living - Premium E-Commerce Website

A complete e-commerce website built with **vanilla HTML, CSS and JavaScript**.
No framework, no build step, no package install. Open `index.html` and it runs.

Live demo: https://azmira-living-cse405.pages.dev/

## Student information

| Item | Details |
|---|---|
| Student Name | Azmira Akter |
| Student ID | 222-0253-203 |
| Department | Department of CSE |
| University | Atish Dipankar University of Science and Technology |
| Course | CSE405 |

## Demo accounts (ID and password)

Use these accounts to test every role. The login page also has one-click
buttons that fill these in for you.

| Role | Email (ID) | Password | What this role can do |
|---|---|---|---|
| Admin (Azmira Akter) | `azmira@student.adust.edu.bd` | `Azmira@405` | Everything: dashboard, products, orders, users and roles, coupons, store settings |
| Admin | `admin@azmiraliving.shop` | `Admin@405` | Same full access as above |
| Manager | `manager@azmiraliving.shop` | `Manager@405` | Dashboard, add and edit products, update order status. Cannot delete products, manage users or change settings |
| Customer | `customer@azmiraliving.shop` | `Customer@405` | Shop, cart, wishlist, checkout, own orders and profile |

You can also register a new account from the website. New accounts always
start with the customer role. An admin can promote any user later from
Admin Panel, then Users and roles.

Coupon codes to try at the cart: `AZMIRA10` (10% off), `STUDENT15` (15% off),
`WELCOME5` (5% off).

## How to run

Option 1, simplest: double click `index.html` and it opens in the browser.

Option 2, local server (recommended for presentation):

```bash
cd azmira-ecommerce-cse405
python -m http.server 8000
```

Then open `http://localhost:8000` in the browser.

## Features

### Storefront
- Premium hero section with floating product cards and motion
- Shop by category: Fashion, Electronics, Home, Beauty (28 products)
- Live search, category filter, price range slider and sorting
- Product quick view with quantity picker and related products
- Wishlist with heart toggle on every product
- Cart drawer with quantity controls, free delivery progress bar and coupons
- Checkout with Cash on Delivery, bKash and Card options
- Order confirmation page, stock reduces automatically after an order

### Accounts and profile
- Register, login and logout with form validation
- Profile page with student information for the admin account
- My orders, wishlist and edit profile tabs

### Admin panel
- Dashboard with revenue, orders, products and users statistics
- Revenue chart drawn with plain Canvas JavaScript
- Low stock alerts and latest orders
- Product management: add, edit and delete (delete is admin only)
- Order management: Pending, Processing, Shipped, Delivered, Cancelled
- Coupon management: add, turn on or off, delete
- User management: change any user role (admin only)
- Store settings: announcement text, delivery fee, free delivery limit
- Reset demo data button, useful before a class presentation

### Role based access control (RBAC)
Every protected action checks the permission list before it runs.
The matrix lives in `js/data.js` under `permissions`.

| Permission | Admin | Manager | Customer | Guest |
|---|---|---|---|---|
| Browse and search | Yes | Yes | Yes | Yes |
| Cart and wishlist | Yes | Yes | Yes | Yes |
| Checkout | Yes | Yes | Yes | No |
| Own orders and profile | Yes | Yes | Yes | No |
| Admin dashboard | Yes | Yes | No | No |
| Add and edit products | Yes | Yes | No | No |
| Delete products | Yes | No | No | No |
| Update order status | Yes | Yes | No | No |
| Manage coupons | Yes | View only | No | No |
| Manage users and roles | Yes | No | No | No |
| Store settings | Yes | No | No | No |

### Brand identity, all hand coded SVG
- Logo mark, full logo and light logo in `assets/brand/`, drawn with SVG paths
- SVG favicon with PNG fallbacks and an Apple touch icon
- 1200 by 1200 square Open Graph share image, square so WhatsApp previews show the whole design, SVG source plus PNG export,
  wired up with Open Graph and Twitter Card meta tags
- Repeating arch and leaf SVG background pattern in the hero, login panel,
  student card, admin sidebar and footer

### Design, motion and responsive layouts
- Direction: a Dhaka boutique shelf. Warm ivory surfaces, deep forest green,
  one terracotta accent, colour carried by the product photographs
- Fraunces display type with Hind Siliguri, a Bangladeshi typeface, for body
- The arch from the logo mark repeats in hero photo frames and category tiles
- Motion that explains: hero headline lines rise in sequence, product rows
  stagger in on scroll, the product photo flies to the cart button, numbers
  count up, admin revenue bars grow with the best day highlighted
- Thin scroll progress line, custom scrollbar in the store colours,
  header that settles on scroll, view transition between pages
- Smooth cart drawer, modal animation and toast notifications
- Four layouts designed separately: mobile up to 640px, tablet 641px to
  1024px, laptop 1025px to 1440px including 1366px, desktop 1441px and wider
- On phones the admin sidebar becomes a horizontal scroll menu and admin
  tables stack into labelled cards, the cart drawer is full width and the
  product modal becomes a bottom sheet
- Hover effects only apply on devices with a real pointer, and reduced
  motion settings are respected

### Data handling
Cart, wishlist, users, products, orders, coupons and settings are stored in
the browser `localStorage`. The first visit loads seed data from `js/data.js`.
After that, every change is saved and survives a page refresh.

## Project structure

```
azmira-ecommerce-cse405/
  index.html            Page shell, header, footer, cart drawer, modal
  css/
    style.css           All styles, design tokens in :root
  js/
    data.js             Seed products, users, orders, coupons, RBAC matrix
    app.js              Store logic, routing, auth, checkout, admin panel
  assets/
    brand/              Hand coded SVG logo, favicon, OG image, pattern
    images/             Product and hero images (Unsplash, free to use)
    screenshots/        Screenshots used in the report
  REPORT.tex            Project report source, compile with LuaLaTeX
  REPORT.pdf            Print ready project report for file submission
  IMAGE-CREDITS.md      Image sources and licence note
  README.md             This file
```

## Technology used

- HTML5 semantic markup
- CSS3 with custom properties, Grid, Flexbox, transitions and keyframes
- Vanilla JavaScript (ES5 style, works from a plain file open)
- Canvas API for the admin revenue chart
- localStorage for data persistence
- Google Fonts: Fraunces and Inter, with system font fallbacks offline

## Notes for presentation

1. Start on the home page, then open Shop and try search and filters.
2. Add a product to the cart and apply coupon `AZMIRA10`.
3. Sign in as the customer and place an order.
4. Sign out, sign in as manager and show that delete, users and settings
   are not available for that role.
5. Sign in as Azmira (admin) and show the full dashboard, user role change
   and store settings.
6. If the data looks messy after testing, use Admin Panel, Store settings,
   then Reset demo data.

Prepared by Azmira Akter, Student ID 222-0253-203, Department of CSE,
Atish Dipankar University of Science and Technology, for CSE405.
