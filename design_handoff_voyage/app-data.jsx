/* ============================================================
   VoyageAI — data layer
   Trips + photos. Images use keyword-matched stock with a
   deterministic fallback so the grid never shows a broken tile.
   ============================================================ */

// Primary: keyword-matched stock (matches the AI category).
// Fallback (onerror): deterministic Picsum seed — always loads.
function photoSrc(keywords, lock, w, h) {
  w = w || 640; h = h || 480;
  return `https://loremflickr.com/${w}/${h}/${encodeURIComponent(keywords)}?lock=${lock}`;
}
function photoFallback(lock, w, h) {
  w = w || 640; h = h || 480;
  return `https://picsum.photos/seed/voyage${lock}/${w}/${h}`;
}

const CATEGORIES = ["Scenery", "People", "Food", "Animals"];

// aspect helpers for masonry rhythm
const AR = { portrait: "3 / 4", tall: "4 / 5", square: "1 / 1", land: "4 / 3", wide: "3 / 2" };

// ---- Trips (dashboard) -------------------------------------------------
const TRIPS = [
  {
    id: "kyoto",
    name: "Kyoto in Autumn",
    place: "Japan",
    date: "Nov 2025",
    count: 248,
    tags: ["Scenery", "Food", "People", "Animals"],
    cover: { kw: "kyoto,temple,autumn", lock: 31 },
    palette: "#b5562f",
  },
  {
    id: "amalfi",
    name: "The Amalfi Coast",
    place: "Italy",
    date: "Jun 2025",
    count: 187,
    tags: ["Scenery", "Food"],
    cover: { kw: "amalfi,coast,italy", lock: 12 },
    palette: "#2f6f8f",
  },
  {
    id: "patagonia",
    name: "Patagonia Trek",
    place: "Chile",
    date: "Mar 2025",
    count: 412,
    tags: ["Scenery", "Animals"],
    cover: { kw: "patagonia,mountain,glacier", lock: 47 },
    palette: "#3f6b54",
  },
  {
    id: "marrakech",
    name: "Marrakech Markets",
    place: "Morocco",
    date: "Jan 2025",
    count: 156,
    tags: ["People", "Food", "Scenery"],
    cover: { kw: "marrakech,market,morocco", lock: 58 },
    palette: "#c08a2d",
  },
  {
    id: "iceland",
    name: "Iceland Ring Road",
    place: "Iceland",
    date: "Sep 2024",
    count: 533,
    tags: ["Scenery", "Animals"],
    cover: { kw: "iceland,waterfall,landscape", lock: 73 },
    palette: "#4a6b86",
  },
  {
    id: "lisbon",
    name: "A Weekend in Lisbon",
    place: "Portugal",
    date: "May 2024",
    count: 98,
    tags: ["People", "Food", "Scenery"],
    cover: { kw: "lisbon,tram,street", lock: 88 },
    palette: "#b5613f",
  },
  {
    id: "tokyo",
    name: "Tokyo — Spring",
    place: "Japan",
    date: "Apr 2026",
    count: 0, // empty state demo
    tags: [],
    cover: null,
    palette: "#9a6f8f",
    upcoming: true,
  },
];

// ---- Photos for the Kyoto gallery -------------------------------------
function makeKyotoPhotos() {
  const defs = [
    ["Scenery", "kyoto,temple,maple", AR.wide, "Kiyomizu-dera at dusk", "Nov 18"],
    ["Food", "ramen,japanese,food", AR.square, "Late-night ramen, Pontocho", "Nov 18"],
    ["People", "japan,kimono,people", AR.portrait, "Kimono walk, Gion", "Nov 17"],
    ["Scenery", "kyoto,bamboo,forest", AR.tall, "Arashiyama bamboo grove", "Nov 17"],
    ["Scenery", "kyoto,pagoda,autumn", AR.land, "To-ji pagoda, golden hour", "Nov 16"],
    ["Food", "matcha,dessert,japan", AR.square, "Matcha parfait", "Nov 16"],
    ["People", "japan,monk,temple", AR.portrait, "Morning prayers", "Nov 16"],
    ["Scenery", "fushimi,torii,shrine", AR.tall, "Fushimi Inari torii", "Nov 15"],
    ["Food", "sushi,japanese,plate", AR.wide, "Omakase counter", "Nov 15"],
    ["Scenery", "kyoto,river,bridge", AR.land, "Kamo River morning", "Nov 15"],
    ["People", "street,japan,crowd", AR.square, "Nishiki Market crowd", "Nov 14"],
    ["Scenery", "kyoto,garden,moss", AR.portrait, "Moss garden, Saiho-ji", "Nov 14"],
    ["Food", "tea,ceremony,japan", AR.land, "Tea house ceremony", "Nov 14"],
    ["Scenery", "japan,maple,autumn", AR.wide, "Eikan-do maples", "Nov 13"],
    ["People", "japan,festival,lantern", AR.tall, "Lantern festival", "Nov 13"],
    ["Food", "wagyu,grill,japan", AR.square, "Wagyu, charcoal-grilled", "Nov 13"],
    ["Scenery", "kyoto,castle,night", AR.land, "Nijo Castle lit up", "Nov 12"],
    ["Scenery", "japan,mountain,mist", AR.portrait, "Hiei misty ridgeline", "Nov 12"],
    ["People", "japan,artisan,craft", AR.square, "Indigo dyer at work", "Nov 12"],
    ["Food", "mochi,sweets,japan", AR.land, "Fresh-pounded mochi", "Nov 11"],
    ["Animals", "deer,nara,japan", AR.land, "Nara deer at Todai-ji", "Nov 17"],
    ["Animals", "monkey,japan", AR.portrait, "Arashiyama macaques", "Nov 16"],
    ["Animals", "cat,street,japan", AR.square, "Alley cat, Gion", "Nov 15"],
    ["Animals", "crane,bird,japan", AR.tall, "Cranes at the shrine", "Nov 13"],
  ];
  return defs.map((d, i) => ({
    id: "k" + i,
    cat: d[0],
    kw: d[1],
    aspect: d[2],
    title: d[3],
    date: d[4],
    lock: 200 + i,
    conf: 0.82 + ((i * 7) % 17) / 100, // mock AI confidence 0.82–0.99
  }));
}
const KYOTO_PHOTOS = makeKyotoPhotos();

Object.assign(window, {
  photoSrc, photoFallback, CATEGORIES, AR, TRIPS, KYOTO_PHOTOS,
});
