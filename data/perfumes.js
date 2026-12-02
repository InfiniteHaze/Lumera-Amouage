// Lumera Parfum Collection — Official Perfume Catalog (English Only with Original Bottle Images)
const perfumes = [
  { id: 1, name: "L'Immensité", brand: "Louis Vuitton", category: "Men", notes: "Ginger, Grapefruit & Amber", image: "/assets/bottles/1.jpg" },
  { id: 2, name: "Imagination", brand: "Louis Vuitton", category: "Unisex", notes: "Black Tea, Bergamot & Ambroxan", image: "/assets/bottles/2.jpg" },
  { id: 3, name: "Afternoon Swim", brand: "Louis Vuitton", category: "Unisex", notes: "Mandarin, Orange & Bergamot", image: "/assets/bottles/3.jpg" },
  { id: 4, name: "Pacific Chill", brand: "Louis Vuitton", category: "Unisex", notes: "Blackcurrant, Mint & Basil", image: "/assets/bottles/4.jpg" },
  { id: 5, name: "Cactus Garden", brand: "Louis Vuitton", category: "Unisex", notes: "Maté, Bergamot & Lemongrass", image: "/assets/bottles/5.jpg" },
  { id: 6, name: "Lacoste Blanc (L.12.12 White)", brand: "Lacoste", category: "Men", notes: "Grapefruit, Cardamom & Cedar", image: "/assets/bottles/6.jpg" },
  { id: 7, name: "Booster", brand: "Lacoste", category: "Men", notes: "Peppermint & Eucalyptus", image: "/assets/bottles/7.jpg" },
  { id: 8, name: "Bleu de Chanel", brand: "Chanel", category: "Men", notes: "Citrus, Cedar & Sandalwood", image: "/assets/bottles/8.jpg" },
  { id: 9, name: "Bleu de Chanel Parfum", brand: "Chanel", category: "Men", notes: "Warm Amber, Cedar & Tonka Bean", image: "/assets/bottles/9.jpg" },
  { id: 10, name: "Y Eau de Toilette", brand: "Yves Saint Laurent", category: "Men", notes: "Bergamot, Sage & Cedarwood", image: "/assets/bottles/10.jpg" },
  { id: 11, name: "Y Eau de Parfum", brand: "Yves Saint Laurent", category: "Men", notes: "Apple, Sage & Amber Wood", image: "/assets/bottles/11.jpg" },
  { id: 12, name: "MYSLF", brand: "Yves Saint Laurent", category: "Men", notes: "Orange Blossom & Patchouli", image: "/assets/bottles/12.jpg" },
  { id: 13, name: "Hacivat", brand: "Nishane", category: "Unisex", notes: "Pineapple, Grapefruit & Oakmoss", image: "/assets/bottles/13.jpg" },
  { id: 14, name: "Hundred Silent Ways", brand: "Nishane", category: "Women", notes: "Tuberose, Peach & Vanilla", image: "/assets/bottles/14.jpg" },
  { id: 15, name: "Terre d'Hermès", brand: "Hermès", category: "Men", notes: "Orange, Flint & Vetiver", image: "/assets/bottles/15.jpg" },
  { id: 16, name: "Eros", brand: "Versace", category: "Men", notes: "Green Mint, Apple & Vanilla", image: "/assets/bottles/16.jpg" },
  { id: 17, name: "Sauvage", brand: "Dior", category: "Men", notes: "Calabrian Bergamot & Ambroxan", image: "/assets/bottles/17.jpg" },
  { id: 18, name: "Aventus", brand: "Creed", category: "Men", notes: "Smoky Pineapple, Birch & Musk", image: "/assets/bottles/18.jpg" },
  { id: 19, name: "Ultra Male", brand: "Jean Paul Gaultier", category: "Men", notes: "Pear, Black Lavender & Cinnamon", image: "/assets/bottles/19.jpg" },
  { id: 20, name: "Le Beau Paradise Garden", brand: "Jean Paul Gaultier", category: "Men", notes: "Coconut, Fig & Tonka Bean", image: "/assets/bottles/20.jpg" },
  { id: 21, name: "Baccarat Rouge 540", brand: "Maison Francis Kurkdjian", category: "Unisex", notes: "Jasmine, Saffron & Ambergris", image: "/assets/bottles/21.jpg" },
  { id: 22, name: "Passion Woman", brand: "Franck Olivier", category: "Women", notes: "Enchanting Fruity Floral Bouquet", image: "/assets/bottles/22.jpg" },
  { id: 23, name: "Summer Hammer", brand: "Lorenzo Pazzaglia", category: "Unisex", notes: "Mango, Caribbean Rum & Sandalwood", image: "/assets/bottles/23.jpg" },
  { id: 24, name: "Eden Juicy Apple 01", brand: "Kayali", category: "Women", notes: "Red Apple & Wild Berries", image: "/assets/bottles/24.jpg" },
  { id: 25, name: "Bois Impérial", brand: "Essential Parfums", category: "Unisex", notes: "Akigalawood, Vetiver & Thai Basil", image: "/assets/bottles/25.jpg" },
  { id: 26, name: "Erba Pura", brand: "Xerjoff", category: "Unisex", notes: "Mediterranean Fruits & Vanilla", image: "/assets/bottles/26.jpg" },
  { id: 27, name: "Invictus", brand: "Paco Rabanne", category: "Men", notes: "Sea Notes, Grapefruit & Bay Leaf", image: "/assets/bottles/27.jpg" },
  { id: 28, name: "Megamare", brand: "Orto Parisi", category: "Unisex", notes: "Oceanic Breeze & Marine Seaweed", image: "/assets/bottles/28.jpg" },
  { id: 29, name: "Stronger With You", brand: "Emporio Armani", category: "Men", notes: "Cardamom, Chestnut & Vanilla", image: "/assets/bottles/29.jpg" },
  { id: 30, name: "Wanted", brand: "Azzaro", category: "Men", notes: "Lemon, Ginger & Cardamom", image: "/assets/bottles/30.jpg" },
  { id: 31, name: "Vibrato", brand: "Sospiro", category: "Unisex", notes: "Grapefruit, Ginger & Musk", image: "/assets/bottles/31.jpg" },
  { id: 32, name: "Kenzo pour Homme", brand: "Kenzo", category: "Men", notes: "Marine Notes & Cedarwood", image: "/assets/bottles/32.jpg" },
  { id: 33, name: "Versace Pour Homme", brand: "Versace", category: "Men", notes: "Calabrian Lemon, Neroli & Cedar", image: "/assets/bottles/33.jpg" },
  { id: 34, name: "Reflection Man", brand: "Amouage", category: "Men", notes: "Rosemary, Jasmine & Orris", image: "/assets/bottles/34.jpg" },
  { id: 35, name: "Hersh Lahab", brand: "Alezz Oud", category: "Unisex", notes: "Warm Amber & Oriental Spices", image: "/assets/bottles/35.jpg" },
  { id: 36, name: "Light Blue Pour Homme", brand: "Dolce & Gabbana", category: "Men", notes: "Sicilian Mandarin & Grapefruit", image: "/assets/bottles/36.jpg" },
  { id: 37, name: "L'Eau d'Issey Pour Homme", brand: "Issey Miyake", category: "Men", notes: "Yuzu, Nutmeg & Sandalwood", image: "/assets/bottles/37.jpg" }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = perfumes;
}
