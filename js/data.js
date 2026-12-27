/* Azmira Living - seed data
   CSE405 project by Azmira Akter (222-0253-203), Dept. of CSE, ADUST.
   All product images are from Unsplash (free to use). See IMAGE-CREDITS.md. */
window.AZMIRA_SEED = {
  settings: {
    storeName: "Azmira Living",
    announcement: "Free delivery inside Dhaka on orders over ৳2,000 | Use code AZMIRA10 for 10% off",
    deliveryFee: 80,
    freeDeliveryOver: 2000
  },
  /* Role based access control matrix.
     admin    : full control (products, orders, users, coupons, settings)
     manager  : products and orders, cannot manage users or settings, cannot delete
     customer : shop, checkout, own orders and profile
     guest    : browse, search, cart and wishlist only */
  permissions: {
    admin:    ["dashboard", "products:write", "products:delete", "orders:write", "users:write", "coupons:write", "settings:write"],
    manager:  ["dashboard", "products:write", "orders:write"],
    customer: ["shop", "checkout", "orders:own", "profile"],
    guest:    ["shop"]
  },
  users: [
    {
      name: "Azmira Akter",
      email: "azmira@student.adust.edu.bd",
      password: "Azmira@405",
      role: "admin",
      phone: "+880 1XXX-XXXXXX",
      address: "Dhaka, Bangladesh",
      studentId: "222-0253-203",
      department: "Department of CSE",
      university: "Atish Dipankar University of Science and Technology",
      course: "CSE405"
    },
    { name: "Store Admin", email: "admin@azmiraliving.shop", password: "Admin@405", role: "admin", phone: "+880 1700-000001", address: "Dhaka, Bangladesh" },
    { name: "Shop Manager", email: "manager@azmiraliving.shop", password: "Manager@405", role: "manager", phone: "+880 1700-000002", address: "Dhaka, Bangladesh" },
    { name: "Demo Customer", email: "customer@azmiraliving.shop", password: "Customer@405", role: "customer", phone: "+880 1700-000003", address: "Mirpur, Dhaka" }
  ],
  coupons: [
    { code: "AZMIRA10", percent: 10, active: true },
    { code: "STUDENT15", percent: 15, active: true },
    { code: "WELCOME5", percent: 5, active: true }
  ],
  products: [
    { id: 1,  name: "Aurora Wireless Headphones", category: "Electronics", price: 6490, oldPrice: 8490, stock: 24, rating: 4.8, reviews: 214, img: "assets/images/headphones.jpg", tag: "Bestseller", desc: "Over-ear wireless headphones with deep bass, soft memory-foam cushions and up to 40 hours of battery life." },
    { id: 2,  name: "Meridian Minimal Watch", category: "Fashion", price: 8950, oldPrice: 11500, stock: 12, rating: 4.9, reviews: 167, img: "assets/images/watch.jpg", tag: "Premium", desc: "A minimal white dial watch with a slim steel case and soft silicone strap." },
    { id: 3,  name: "Velocity Runner Sneakers", category: "Fashion", price: 5490, oldPrice: 6990, stock: 38, rating: 4.7, reviews: 342, img: "assets/images/sneakers-red.jpg", tag: "Trending", desc: "Lightweight knit runners with responsive foam cushioning, made for daily miles in Dhaka heat." },
    { id: 4,  name: "Solstice Sunglasses", category: "Fashion", price: 2450, oldPrice: 3200, stock: 51, rating: 4.6, reviews: 98, img: "assets/images/sunglasses.jpg", tag: "", desc: "Polarised UV400 lenses in a hand-finished acetate frame. Includes a hard case and microfibre cloth." },
    { id: 5,  name: "Milano Leather Handbag", category: "Fashion", price: 7850, oldPrice: 9900, stock: 9, rating: 4.9, reviews: 186, img: "assets/images/handbag.jpg", tag: "Premium", desc: "Structured full-grain leather handbag with gold-tone hardware and a suede-lined interior." },
    { id: 6,  name: "Noir Botanica Perfume 50ml", category: "Beauty", price: 4250, oldPrice: 5200, stock: 30, rating: 4.8, reviews: 229, img: "assets/images/perfume.jpg", tag: "Bestseller", desc: "Notes of black tea, jasmine and warm amber. Long lasting eau de parfum, 50ml." },
    { id: 7,  name: "Glow Vitamin C Cream", category: "Beauty", price: 1650, oldPrice: 2100, stock: 64, rating: 4.7, reviews: 411, img: "assets/images/serum.jpg", tag: "Trending", desc: "Vitamin C brightening cream with hyaluronic acid for an even, healthy glow." },
    { id: 8,  name: "Oslo Lounge Chair", category: "Home", price: 18900, oldPrice: 23500, stock: 6, rating: 4.9, reviews: 74, img: "assets/images/chair.jpg", tag: "Premium", desc: "Sculpted lounge chair in bouclé fabric with solid oak legs. Assembles in ten minutes." },
    { id: 9,  name: "Halo Floor Lamp", category: "Home", price: 3450, oldPrice: 4300, stock: 27, rating: 4.6, reviews: 121, img: "assets/images/lamp.jpg", tag: "", desc: "Warm 2700K floor lamp with a matte black stem and adjustable head." },
    { id: 10, name: "Terra Potted Succulent", category: "Home", price: 1250, oldPrice: 1600, stock: 42, rating: 4.5, reviews: 88, img: "assets/images/plant.jpg", tag: "", desc: "A healthy succulent in a hand-thrown ceramic pot. Care card included." },
    { id: 11, name: "RetroFrame Instant Camera", category: "Electronics", price: 14500, oldPrice: 17800, stock: 5, rating: 4.9, reviews: 63, img: "assets/images/camera.jpg", tag: "Premium", desc: "Retro instant camera that prints credit card size photos in about 90 seconds. Film pack included." },
    { id: 12, name: "Tactile Mechanical Keyboard", category: "Electronics", price: 5850, oldPrice: 7200, stock: 33, rating: 4.8, reviews: 276, img: "assets/images/keyboard.jpg", tag: "Bestseller", desc: "Hot-swappable mechanical keyboard with PBT keycaps, Bluetooth and USB-C." },
    { id: 13, name: "Precision Wireless Mouse", category: "Electronics", price: 2950, oldPrice: 3600, stock: 58, rating: 4.7, reviews: 194, img: "assets/images/mouse.jpg", tag: "", desc: "Ergonomic wireless mouse with silent clicks and a 4000 DPI optical sensor." },
    { id: 14, name: "Voyager Canvas Backpack", category: "Fashion", price: 3950, oldPrice: 4900, stock: 21, rating: 4.8, reviews: 158, img: "assets/images/backpack.jpg", tag: "", desc: "Waxed canvas backpack with a padded 15 inch laptop sleeve and leather trims." },
    { id: 15, name: "Heritage Leather Jacket", category: "Fashion", price: 12450, oldPrice: 15800, stock: 8, rating: 4.9, reviews: 92, img: "assets/images/jacket.jpg", tag: "Premium", desc: "Classic biker jacket in soft lambskin leather with quilted shoulders." },
    { id: 16, name: "Blossom Evening Dress", category: "Fashion", price: 6850, oldPrice: 8500, stock: 14, rating: 4.7, reviews: 117, img: "assets/images/dress.jpg", tag: "New", desc: "Flowing chiffon evening dress with hand-finished detailing. Sizes S to XL." },
    { id: 17, name: "Retro Street Sneakers", category: "Fashion", price: 4650, oldPrice: 5800, stock: 44, rating: 4.6, reviews: 203, img: "assets/images/sneakers-white.jpg", tag: "", desc: "Retro street sneakers in warm tan tones with all-day cushioning." },
    { id: 18, name: "Pulse True Wireless Earbuds", category: "Electronics", price: 3450, oldPrice: 4500, stock: 72, rating: 4.6, reviews: 388, img: "assets/images/earbuds.jpg", tag: "Trending", desc: "True wireless earbuds with active noise cancellation and wireless charging." },
    { id: 19, name: "EchoRoom Smart Speaker", category: "Electronics", price: 7250, oldPrice: 8900, stock: 19, rating: 4.7, reviews: 141, img: "assets/images/speaker.jpg", tag: "", desc: "Room-filling 360 degree sound with voice assistant and multi-room pairing." },
    { id: 20, name: "PulseFit Smartwatch Series 5", category: "Electronics", price: 9950, oldPrice: 12450, stock: 26, rating: 4.8, reviews: 264, img: "assets/images/smartwatch.jpg", tag: "Bestseller", desc: "AMOLED display, heart-rate and sleep tracking, 14-day battery life." },
    { id: 21, name: "Botanic Facial Care Set", category: "Beauty", price: 2850, oldPrice: 3600, stock: 37, rating: 4.7, reviews: 176, img: "assets/images/skincare.jpg", tag: "New", desc: "Cleanser, toner and moisturiser trio with botanical extracts for daily care." },
    { id: 22, name: "Nordic Three-Seat Sofa", category: "Home", price: 58900, oldPrice: 69500, stock: 4, rating: 4.9, reviews: 41, img: "assets/images/sofa.jpg", tag: "Premium", desc: "Deep-seat three-seater in stain-resistant woven fabric with solid wood frame." },
    { id: 23, name: "Slim Leather Wallet", category: "Fashion", price: 1450, oldPrice: 1900, stock: 83, rating: 4.6, reviews: 231, img: "assets/images/wallet.jpg", tag: "", desc: "RFID-shielded slim wallet in vegetable-tanned leather, holds 8 cards." },
    { id: 24, name: "Hydra Steel Bottle 1L", category: "Home", price: 1150, oldPrice: 1450, stock: 96, rating: 4.5, reviews: 154, img: "assets/images/bottle.jpg", tag: "", desc: "Double-wall vacuum insulated bottle. Keeps drinks cold for 24 hours." },
    { id: 25, name: "Velvet Matte Lipstick", category: "Beauty", price: 850, oldPrice: 1100, stock: 120, rating: 4.6, reviews: 297, img: "assets/images/lipstick.jpg", tag: "Trending", desc: "Weightless matte lipstick with vitamin E. Twelve shades, one swipe colour." },
    { id: 26, name: "Cloud Whip Moisturiser", category: "Beauty", price: 1350, oldPrice: 1750, stock: 55, rating: 4.7, reviews: 208, img: "assets/images/cream.jpg", tag: "", desc: "Ceramide moisturiser that locks in hydration for 72 hours without grease." },
    { id: 27, name: "Artisan Ceramic Vase Set", category: "Home", price: 2250, oldPrice: 2900, stock: 18, rating: 4.8, reviews: 67, img: "assets/images/vase.jpg", tag: "New", desc: "Set of three hand-glazed ceramic vases in calm earth tones." },
    { id: 28, name: "Ceramic Coffee Mug Set", category: "Home", price: 2650, oldPrice: 3300, stock: 29, rating: 4.7, reviews: 112, img: "assets/images/coffee.jpg", tag: "", desc: "Set of two hand-glazed ceramic mugs for slow mornings and long adda." }
  ],
  orders: [
    { id: "AL-1001", email: "customer@azmiraliving.shop", name: "Demo Customer", phone: "+880 1700-000003", address: "Mirpur, Dhaka", payment: "Cash on Delivery", status: "Delivered", date: "2026-12-18", items: [{ id: 1, name: "Aurora Wireless Headphones", price: 6490, qty: 1 }, { id: 18, name: "Pulse True Wireless Earbuds", price: 3450, qty: 1 }], subtotal: 9940, discount: 994, delivery: 0, total: 8946 },
    { id: "AL-1002", email: "customer@azmiraliving.shop", name: "Demo Customer", phone: "+880 1700-000003", address: "Mirpur, Dhaka", payment: "bKash", status: "Shipped", date: "2026-12-22", items: [{ id: 7, name: "Glow Vitamin C Cream", price: 1650, qty: 2 }], subtotal: 3300, discount: 0, delivery: 0, total: 3300 },
    { id: "AL-1003", email: "azmira@student.adust.edu.bd", name: "Azmira Akter", phone: "+880 1XXX-XXXXXX", address: "Dhaka, Bangladesh", payment: "Cash on Delivery", status: "Processing", date: "2026-12-25", items: [{ id: 5, name: "Milano Leather Handbag", price: 7850, qty: 1 }, { id: 6, name: "Noir Botanica Perfume 50ml", price: 4250, qty: 1 }], subtotal: 12100, discount: 1815, delivery: 0, total: 10285 },
    { id: "AL-1004", email: "rahim@example.com", name: "Rahim Uddin", phone: "+880 1800-111222", address: "Uttara, Dhaka", payment: "Cash on Delivery", status: "Pending", date: "2026-12-26", items: [{ id: 20, name: "PulseFit Smartwatch Series 5", price: 9950, qty: 1 }], subtotal: 9950, discount: 0, delivery: 0, total: 9950 },
    { id: "AL-1005", email: "nusrat@example.com", name: "Nusrat Jahan", phone: "+880 1900-333444", address: "Banani, Dhaka", payment: "Card", status: "Delivered", date: "2026-12-20", items: [{ id: 8, name: "Oslo Lounge Chair", price: 18900, qty: 1 }, { id: 9, name: "Halo Floor Lamp", price: 3450, qty: 1 }], subtotal: 22350, discount: 2235, delivery: 0, total: 20115 },
    { id: "AL-1006", email: "tanvir@example.com", name: "Tanvir Hasan", phone: "+880 1600-555666", address: "Chattogram", payment: "bKash", status: "Processing", date: "2026-12-26", items: [{ id: 12, name: "Tactile Mechanical Keyboard", price: 5850, qty: 1 }, { id: 13, name: "Precision Wireless Mouse", price: 2950, qty: 1 }], subtotal: 8800, discount: 440, delivery: 0, total: 8360 }
  ]
};
