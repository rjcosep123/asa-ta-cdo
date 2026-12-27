/* ============================================================
   ASA TA? — CAFÉ DATA  (edit this ONE file to add/update cafés)
   ------------------------------------------------------------
   Add a café: copy any block, change the values.
   lat/lng: right-click the spot in Google Maps -> copy coordinates.
            (Pins here are approximate by street/area — verify exact pin)
   hours: [[open, close] x7 for Mon..Sun, 24h]  [0,0] = closed that day.
          Close after midnight allowed, e.g. [8,25] = 1:00 AM.
   menu: grouped by category, prices in pesos (₱). Menus below are
         starter/sample prices — owners should confirm & update theirs.
   tags: study | budget | wifi | view | late | chill | pet | outdoor
   ============================================================ */
function everyday(o, c) { return Array.from({ length: 7 }, () => [o, c]); }
function week(monThu, friSat, sun) { return [monThu, monThu, monThu, monThu, friSat, friSat, sun]; }
const CLOSED = [0, 0];

window.CITIES = [
  { id: "cdo", name: "Cagayan de Oro", center: [8.4700, 124.6300], zoom: 13 },
  // Expand later, e.g.: { id: "dc", name: "Davao City", center: [7.0731, 125.6127], zoom: 13 },
];

window.CAFES = [
  {
    id: "bean-voyage",
    name: "Bean Voyage",
    city: "cdo", area: "Cogon · Porfirio Chavez St",
    address: "Porfirio Chavez St., Cogon, Cagayan de Oro City",
    lat: 8.4795, lng: 124.6400,
    rating: 4.6, reviews: 340, priceLevel: 2, minDrink: 120,
    tags: ["chill", "wifi"], amenities: { wifi: true, power: true, pet: false, outdoor: false, parking: false },
    hours: week([11, 23], [11, 23], CLOSED),
    phone: "",
    image: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1000&auto=format&fit=crop",
    vibe: "Travel-inspired café — maps, signages and travel photos on the walls, and a menu that looks like a passport. Uses Arabica beans from Bukidnon farmers, and was first in Mindanao to serve edible 'selfie coffee'.",
    mustTry: "Selfie Coffee (edible photo print)",
    menu: [
      { category: "Espresso", items: [
        { name: "Americano", price: 120 },
        { name: "Latte", price: 145, popular: true },
        { name: "Selfie Coffee", price: 185, popular: true },
        { name: "Cold Brew", price: 160 },
      ]},
      { category: "Non-Coffee & More", items: [
        { name: "Matcha Latte", price: 155 },
        { name: "Tsokolate", price: 140 },
      ]},
      { category: "Pastry & Bites", items: [
        { name: "Croissant", price: 110 },
        { name: "Pasta of the Day", price: 210 },
      ]},
    ],
  },
  {
    id: "bowerbird-coffee",
    name: "Bowerbird Coffee",
    city: "cdo", area: "Justo Ramonal St",
    address: "62 Justo Ramonal St., Cagayan de Oro City",
    lat: 8.4798696, lng: 124.6484661,
    rating: 4.8, reviews: 165, priceLevel: 2, minDrink: 110,
    tags: ["study", "chill", "wifi"], amenities: { wifi: true, power: true, pet: true, outdoor: false, parking: false },
    hours: [CLOSED, [10, 20], [10, 20], [10, 20], [10, 20], [10, 20], [13, 20]],
    phone: "0967 390 6767",
    image: "https://images.unsplash.com/photo-1445116572660-236099ec97a0?q=80&w=1000&auto=format&fit=crop",
    vibe: "Southeast-Asian hole-in-the-wall café started as a 2017 pop-up — now a cozy, thrifted, art-filled space for espresso lovers. Quiet, air-conditioned, great for studying. Local beans.",
    mustTry: "Espresso / Spanish Latte",
    menu: [
      { category: "Espresso", items: [
        { name: "Espresso", price: 110, popular: true },
        { name: "Iced Americano", price: 120 },
        { name: "Spanish Latte", price: 150, popular: true },
        { name: "Hazelnut Latte", price: 155 },
        { name: "Hojicha Latte", price: 160 },
      ]},
      { category: "Non-Coffee & More", items: [
        { name: "Matcha Latte", price: 155 },
        { name: "Hot Tablea", price: 140 },
      ]},
      { category: "Pastry & Bites", items: [
        { name: "Grilled Cheese Sandwich", price: 175, popular: true },
        { name: "Tuna Pasta", price: 220 },
        { name: "Korean Bun", price: 120 },
      ]},
    ],
  },
  {
    id: "coffee-space",
    name: "Coffee Space",
    city: "cdo", area: "Upper Carmen",
    address: "Block 2 Lot 3, 4C's Bricks Building, Golden Glow Commercial Strip, PN Roa Macapagal Drive, Upper Carmen, Cagayan de Oro",
    lat: 8.4835, lng: 124.6270,
    rating: 4.5, reviews: 230, priceLevel: 2, minDrink: 115,
    tags: ["study", "wifi", "budget"], amenities: { wifi: true, power: true, pet: false, outdoor: true, parking: true },
    hours: everyday(8, 21),
    phone: "",
    image: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?q=80&w=1000&auto=format&fit=crop",
    vibe: "Travel-themed coworking café by the airport road — built for digital nomads and students. Beans from Northern Mindanao farmers, pastries baked by local moms.",
    mustTry: "Northern Mindanao blend latte",
    menu: [
      { category: "Espresso", items: [
        { name: "Americano", price: 115 },
        { name: "Latte", price: 140, popular: true },
        { name: "Spanish Latte", price: 150 },
        { name: "Iced Coffee", price: 130 },
      ]},
      { category: "Non-Coffee & More", items: [
        { name: "Matcha Latte", price: 150 },
        { name: "Chocolate", price: 140 },
      ]},
      { category: "Pastry & Bites", items: [
        { name: "Homemade Brownie", price: 95, popular: true },
        { name: "Banana Bread", price: 85 },
        { name: "Pancake Plate", price: 180 },
      ]},
    ],
  },
  {
    id: "paradigm",
    name: "Paradigm Coffee & Cocktail",
    city: "cdo", area: "2nd Street · Nazareth",
    address: "74 2nd St, Cagayan de Oro City",
    lat: 8.4742441, lng: 124.6484768,
    rating: 4.8, reviews: 391, priceLevel: 2, minDrink: 140,
    tags: ["chill", "late", "view"], amenities: { wifi: true, power: true, pet: false, outdoor: true, parking: true },
    hours: week([9, 22], [9, 23], [9, 22]),
    phone: "",
    image: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?q=80&w=1000&auto=format&fit=crop",
    vibe: "Beautifully designed coffee-by-day, cocktail-by-night spot that's become a CDO favorite. Come for specialty coffee, stay for golden-hour drinks.",
    mustTry: "Paradigm signature cold brew",
    menu: [
      { category: "Espresso", items: [
        { name: "Americano", price: 140 },
        { name: "Latte", price: 165, popular: true },
        { name: "Signature Cold Brew", price: 180, popular: true },
        { name: "Espresso Tonic", price: 175 },
      ]},
      { category: "Cocktails (evening)", items: [
        { name: "Espresso Martini", price: 320, popular: true },
        { name: "Negroni", price: 340 },
        { name: "House Cocktail of the Day", price: 290 },
      ]},
      { category: "Non-Coffee & More", items: [
        { name: "Matcha Tonic", price: 170 },
        { name: "Kombucha", price: 150 },
      ]},
    ],
  },
  {
    id: "bos-centrio",
    name: "Bo's Coffee — Centrio",
    city: "cdo", area: "Divisoria · Centrio",
    address: "Centrio Mall, C.M. Recto Ave. cor. Corrales Ave., Divisoria, Cagayan de Oro",
    lat: 8.4863, lng: 124.6426,
    rating: 4.5, reviews: 903, priceLevel: 2, minDrink: 115,
    tags: ["wifi", "study", "late"],
    amenities: { wifi: true, power: true, pet: false, outdoor: true, parking: true },
    hours: everyday(7, 23), phone: "",
    image: "https://images.unsplash.com/photo-1521017432531-fbd92d0c3543?q=80&w=1000&auto=format&fit=crop",
    vibe: "Homegrown Filipino chain serving Mindanao beans. Big tables, reliable Wi-Fi, easy meet-up spot right at Centrio.",
    mustTry: "Bo's Iced Coffee",
    menu: [
      { category: "Espresso", items: [
        { name: "Americano", price: 115, popular: true },
        { name: "Bo's Iced Coffee", price: 130, popular: true },
        { name: "Caffè Latte", price: 140 },
        { name: "Capsule Mocha Frappe", price: 175 },
      ]},
      { category: "Non-Coffee & More", items: [
        { name: "Matcha Latte", price: 155 },
        { name: "Tsokolate Frappe", price: 170 },
      ]},
      { category: "Pastry & Bites", items: [
        { name: "Blueberry Cheesecake", price: 165 },
        { name: "Bo's Chicken Sandwich", price: 220 },
      ]},
    ],
  },
  {
    id: "coffee-bean-centrio",
    name: "The Coffee Bean & Tea Leaf — Centrio",
    city: "cdo", area: "Divisoria · Centrio",
    address: "Centrio Mall, C.M. Recto Ave., Divisoria, Cagayan de Oro",
    lat: 8.4857, lng: 124.6419,
    rating: 4.4, reviews: 655, priceLevel: 3, minDrink: 165,
    tags: ["wifi", "chill", "late"],
    amenities: { wifi: true, power: true, pet: false, outdoor: true, parking: true },
    hours: everyday(7, 22), phone: "",
    image: "https://images.unsplash.com/photo-1453614512568-c4024d13c247?q=80&w=1000&auto=format&fit=crop",
    vibe: "International chain with comfy armchairs and quiet corners. Pricier, but a solid laptop-and-work spot inside Centrio.",
    mustTry: "Iced Vanilla Latte",
    menu: [
      { category: "Espresso", items: [
        { name: "Americano", price: 165 },
        { name: "Iced Vanilla Latte", price: 195, popular: true },
        { name: "Mocha Ice Blended", price: 215, popular: true },
      ]},
      { category: "Tea & Non-Coffee", items: [
        { name: "Matcha Green Tea Latte", price: 205 },
        { name: "Moroccan Mint Tea", price: 175 },
      ]},
      { category: "Pastry & Bites", items: [
        { name: "Butter Croissant", price: 130 },
        { name: "Tuna Melt Panini", price: 245 },
      ]},
    ],
  },
  {
    id: "ucc-sm-downtown",
    name: "UCC Café Terrace — SM CDO Downtown",
    city: "cdo", area: "Lapasan · SM Downtown",
    address: "SM CDO Downtown Premier, C.M. Recto Ave., Lapasan, Cagayan de Oro",
    lat: 8.4867, lng: 124.6506,
    rating: 4.4, reviews: 731, priceLevel: 3, minDrink: 170,
    tags: ["wifi", "chill"],
    amenities: { wifi: true, power: true, pet: false, outdoor: false, parking: true },
    hours: everyday(10, 21), phone: "",
    image: "https://images.unsplash.com/photo-1559925393-8be0ec4767c8?q=80&w=1000&auto=format&fit=crop",
    vibe: "Japanese café terrace inside SM Downtown. Known for siphon coffee and its famous ube and matcha soft-serve desserts.",
    mustTry: "Siphon Black Coffee",
    menu: [
      { category: "Espresso & Siphon", items: [
        { name: "Siphon Black Coffee", price: 195, popular: true },
        { name: "Americano", price: 170 },
        { name: "UCC Blend Cold Brew", price: 190 },
      ]},
      { category: "Non-Coffee & More", items: [
        { name: "Matcha Latte", price: 195 },
        { name: "Ube Soft Serve", price: 150, popular: true },
      ]},
      { category: "Pastry & Bites", items: [
        { name: "Clubhouse Sandwich", price: 265 },
        { name: "Pancakes with Butter & Syrup", price: 210 },
      ]},
    ],
  },
  {
    id: "but-first-sm-uptown",
    name: "But First, Coffee — SM Uptown",
    city: "cdo", area: "Uptown · Masterson Ave",
    address: "SM City Cagayan de Oro (Uptown), Masterson Ave., Cagayan de Oro",
    lat: 8.4774, lng: 124.6136,
    rating: 4.6, reviews: 524, priceLevel: 1, minDrink: 65,
    tags: ["budget", "study", "wifi", "late"],
    amenities: { wifi: true, power: true, pet: true, outdoor: true, parking: true },
    hours: everyday(8, 23), phone: "",
    image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=1000&auto=format&fit=crop",
    vibe: "The student wallet's best friend — quality coffee starting at ₱65. Busy during exam week, so go early for a seat.",
    mustTry: "Salted Caramel Latte",
    menu: [
      { category: "Espresso", items: [
        { name: "Iced Americano", price: 65, popular: true },
        { name: "Salted Caramel Latte", price: 115, popular: true },
        { name: "Spanish Latte", price: 105 },
        { name: "Mocha", price: 120 },
      ]},
      { category: "Non-Coffee & More", items: [
        { name: "Matcha Latte", price: 115 },
        { name: "Dark Chocolate", price: 110 },
      ]},
      { category: "Pastry & Bites", items: [
        { name: "Banana Bread Slice", price: 75 },
        { name: "Chocolate Croissant", price: 95 },
      ]},
    ],
  },
  {
    id: "coffee-project-uptown",
    name: "Coffee Project — SM Uptown",
    city: "cdo", area: "Uptown · Masterson Ave",
    address: "SM City Cagayan de Oro (Uptown), Masterson Ave., Cagayan de Oro",
    lat: 8.4781, lng: 124.6144,
    rating: 4.5, reviews: 447, priceLevel: 2, minDrink: 120,
    tags: ["study", "wifi", "chill"],
    amenities: { wifi: true, power: true, pet: false, outdoor: false, parking: true },
    hours: everyday(8, 22), phone: "",
    image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=1000&auto=format&fit=crop",
    vibe: "Garden-style café with hanging plants and reading nooks. Very photogenic — popular for study dates and group projects.",
    mustTry: "Vietnamese Cold Brew",
    menu: [
      { category: "Espresso", items: [
        { name: "Americano", price: 120 },
        { name: "Vietnamese Cold Brew", price: 155, popular: true },
        { name: "Caramel Macchiato", price: 160 },
      ]},
      { category: "Non-Coffee & More", items: [
        { name: "Matcha Latte", price: 155 },
        { name: "Strawberry Milk", price: 140 },
      ]},
      { category: "Pastry & Bites", items: [
        { name: "Chicken Pesto Sandwich", price: 205 },
        { name: "Nachos Solo", price: 185 },
      ]},
    ],
  },
  {
    id: "starbucks-limketkai",
    name: "Starbucks — Limketkai",
    city: "cdo", area: "Limketkai · Kauswagan",
    address: "Limketkai Mall, Kauswagan Highway, Cagayan de Oro",
    lat: 8.4574, lng: 124.6436,
    rating: 4.4, reviews: 1120, priceLevel: 3, minDrink: 180,
    tags: ["wifi", "late", "study"],
    amenities: { wifi: true, power: true, pet: false, outdoor: true, parking: true },
    hours: everyday(7, 23), phone: "",
    image: "https://images.unsplash.com/photo-1541167760496-1628856ab772?q=80&w=1000&auto=format&fit=crop",
    vibe: "The reliable default by the river at Limketkai, open late, everyone knows the drinks. Good fallback when the group can't decide.",
    mustTry: "Iced Shaken Black Tea",
    menu: [
      { category: "Espresso", items: [
        { name: "Americano", price: 180 },
        { name: "Iced Spanish Latte", price: 215, popular: true },
        { name: "Java Chip Frappuccino®", price: 235, popular: true },
      ]},
      { category: "Non-Coffee & More", items: [
        { name: "Matcha Latte", price: 220 },
        { name: "Iced Shaken Black Tea", price: 190, popular: true },
      ]},
      { category: "Pastry & Bites", items: [
        { name: "Butter Croissant", price: 145 },
        { name: "Chicken Fajita Wrap", price: 255 },
      ]},
    ],
  },
  {
    id: "black-scoop-limketkai",
    name: "Black Scoop Cafe — Limketkai",
    city: "cdo", area: "Divisoria · Corrales Ave",
    address: "172 Corrales Ave, Divisoria, Cagayan de Oro",
    lat: 8.4804668, lng: 124.6478457,
    rating: 4.3, reviews: 173, priceLevel: 2, minDrink: 119,
    tags: ["budget", "chill"],
    amenities: { wifi: true, power: false, pet: true, outdoor: true, parking: true },
    hours: everyday(10, 21), phone: "",
    image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?q=80&w=1000&auto=format&fit=crop",
    vibe: "Coffee + soft-serve + milk tea on Corrales Ave in Divisoria. Great for barkada hangouts after class or work.",
    mustTry: "Black Scoop Soft Serve Latte",
    menu: [
      { category: "Espresso", items: [
        { name: "Americano", price: 119 },
        { name: "Black Scoop Soft Serve Latte", price: 169, popular: true },
      ]},
      { category: "Non-Coffee & More", items: [
        { name: "Matcha Milk Tea", price: 149 },
        { name: "Wintermelon & Pudding", price: 139 },
      ]},
      { category: "Pastry & Bites", items: [
        { name: "Soft Serve Cone", price: 99, popular: true },
        { name: "Cheese Fries", price: 129 },
      ]},
    ],
  },
  {
    id: "bos-pueblo",
    name: "Bo's Coffee — Pueblo Business Park",
    city: "cdo", area: "Pueblo de Oro",
    address: "Pueblo de Oro Business Park, Masterson Ave., Cagayan de Oro",
    lat: 8.4662, lng: 124.6162,
    rating: 4.5, reviews: 389, priceLevel: 2, minDrink: 115,
    tags: ["wifi", "study", "outdoor"],
    amenities: { wifi: true, power: true, pet: true, outdoor: true, parking: true },
    hours: everyday(7, 22), phone: "",
    image: "https://images.unsplash.com/photo-1442512595331-e89e73853f31?q=80&w=1000&auto=format&fit=crop",
    vibe: "Leafy business-park branch with a breezy outdoor terrace. Quieter than the mall branches — good for work sessions.",
    mustTry: "Bo's Iced Coffee",
    menu: [
      { category: "Espresso", items: [
        { name: "Bo's Iced Coffee", price: 130, popular: true },
        { name: "Americano", price: 115 },
        { name: "Brew of the Day", price: 120 },
      ]},
      { category: "Non-Coffee & More", items: [
        { name: "Fresh Lemonade", price: 120 },
        { name: "Hot Tsokolate", price: 145 },
      ]},
      { category: "Pastry & Bites", items: [
        { name: "Banana Bread", price: 95 },
        { name: "Tuna Melt", price: 205 },
      ]},
    ],
  },
];
