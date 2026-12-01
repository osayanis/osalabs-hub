const KEY = "osatemperature.cities";
const DEFAULTS = [
  { name: "Paris", country: "France", lat: 48.8534, lon: 2.3488 },
  { name: "Marseille", country: "France", lat: 43.2965, lon: 5.3698 },
  { name: "Montréal", country: "Canada", lat: 45.5088, lon: -73.5878 },
  { name: "Tokyo", country: "Japon", lat: 35.6895, lon: 139.6917 },
];
const CODES = {0:"Ciel dégagé",1:"Plutôt dégagé",2:"Partiellement nuageux",3:"Couvert",45:"Brouillard",48:"Brouillard givrant",
  51:"Bruine légère",53:"Bruine",55:"Bruine forte",61:"Pluie légère",63:"Pluie",65:"Forte pluie",71:"Neige légère",73:"Neige",75:"Forte neige",
  80:"Averses",81:"Averses",82:"Fortes averses",95:"Orage",96:"Orage et grêle",99:"Orage et grêle"};

const $ = (id) => document.getElementById(id);
let cities = load();

function load() {
  try { const c = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(c) && c.length) return c; } catch {}
  return DEFAULTS.slice();
}
const save = () => localStorage.setItem(KEY, JSON.stringify(cities));

async function fetchTemp(c) {
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code`;
  const r = await fetch(u);
  if (!r.ok) throw new Error("meteo");
  const j = await r.json();
  return j.current;
}

function render(data = {}) {
  const root = $("cities");
  root.textContent = "";
  cities.forEach((c, i) => {
    const d = data[i];
    const t = d ? d.temperature_2m : null;
    const card = document.createElement("div");
    card.className = "card " + (t === null ? "" : t < 5 ? "cold" : t < 18 ? "mild" : t < 28 ? "warm" : "hot");
    const mk = (cls, txt) => { const e = document.createElement("div"); e.className = cls; e.textContent = txt; return e; };
    const rm = document.createElement("button");
    rm.className = "rm"; rm.textContent = "×"; rm.title = "Retirer";
    rm.onclick = () => { cities.splice(i, 1); save(); refresh(); };
    card.append(rm, mk("name", c.name), mk("country", c.country || ""),
      mk("temp", t === null ? "…" : Math.round(t) + " °C"),
      mk("desc", d ? (CODES[d.weather_code] || "") : ""));
    root.append(card);
  });
}

async function refresh() {
  render();
  const res = await Promise.all(cities.map((c) => fetchTemp(c).catch(() => null)));
  render(res);
}

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = $("q").value.trim();
  $("msg").textContent = "";
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=fr`);
    const j = await r.json();
    const p = j.results && j.results[0];
    if (!p) { $("msg").textContent = "Ville introuvable."; return; }
    if (!cities.some((c) => c.lat === p.latitude && c.lon === p.longitude)) {
      cities.push({ name: p.name, country: p.country || "", lat: p.latitude, lon: p.longitude });
      save();
    }
    $("q").value = "";
    refresh();
  } catch { $("msg").textContent = "Recherche impossible (réseau)."; }
});
$("refresh").onclick = refresh;
refresh();
