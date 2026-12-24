/* DISASTOMETER, seismic intelligence platform: front-end prototype.
   Real: USGS feed, wildfire prediction image, layer shapes and parameter counts.
   Demonstration only: building-risk rules and the nearby-events magnitude range. */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const S = { events: [], live: false, win: 7, sel: null, pair: 0, ran: false, mode: 0, all: false, urls: [null, null], risk: null, place: null };

/* ---------- navigation ---------- */
const TABS = [["monitor", "Dashboard"], ["damage", "Damage assessment"], ["model", "Inside the model"], ["risk", "Building risk"], ["magnitude", "Magnitude range"], ["report", "Report"]];
const HOME = ["about", "services", "features", "faqs"];
document.querySelectorAll(".tabs").forEach((n) => (n.innerHTML = TABS.map(([id, t]) => `<a href="#${id}">${t}</a>`).join("")));
function go() {
  const h = location.hash.slice(1), page = TABS.some((p) => p[0] === h) ? h : "overview", part = HOME.includes(h) ? h : "";
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("on", v.id === page));
  const cur = part || (page === "overview" ? page : "monitor");
  document.querySelectorAll("#nav a").forEach((a) => (a.hash === "#" + cur ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  document.querySelectorAll(".view.on .tabs a").forEach((a) => { if (a.hash === "#" + page) { a.setAttribute("aria-current", "page"); a.parentNode.scrollLeft = a.offsetLeft - 60; } });
  if (page === "report") drawReport();
  part ? document.getElementById(part).scrollIntoView() : scrollTo(0, 0);
}
addEventListener("hashchange", go);
addEventListener("load", () => setTimeout(go, 0)); // open every page at its top

/* ---------- home: numbered services ---------- */
const SERV = [
  ["Satellite Building Damage Assess", "Damage Assessment", "Before and after satellite images of the same place go through one network. Its output is a map that marks each building, from no damage to destroyed.", "damage", "Assess a neighbourhood"],
  ["Damage Prediction", "Damage Prediction", "Describe a building: its structure, foundation, roof, age, floors and height. You get a damage grade for a strong earthquake.", "risk", "Check a building"],
  ["Reconstructions Solution", "Reconstruction", "One report brings the event, the damage map and the risky buildings together, with the zones to visit first.", "report", "Open the report"],
  ["Community Resilience Building", "Resilience", "Places that shake often tend to shake again in a similar range. See what is usual near a city, so it can prepare.", "magnitude", "Check a city"],
  ["Live Earthquake Dashboard", "Live Dashboard", "Every earthquake reported by USGS in the last 30 days: where it was, how strong, how deep and how it compares.", "monitor", "Open the dashboard"]];
function serve(i) {
  const [, h, p, id, l] = SERV[i];
  $("#slist").innerHTML = SERV.map((x, k) => `<button aria-pressed="${k === i}" data-k="${k}"><span>0${k + 1}</span><span>${x[0]}</span></button>`).join("");
  $("#scard").innerHTML = `<h3>${h}</h3><p>${p}</p><a href="#${id}">${l}</a> <i style="color:var(--red);font-style:normal">→</i>`;
}
$("#slist").onclick = (e) => { const b = e.target.closest("[data-k]"); if (b) { serve(+b.dataset.k); $(`#slist [data-k="${b.dataset.k}"]`).focus(); } };

/* ---------- dotted world map (Miller projection, 360 units wide) ---------- */
const mil = (a) => 1.25 * Math.log(Math.tan(Math.PI / 4 + (0.4 * a * Math.PI) / 180)), TOP = mil(84);
const MY = (lat) => (TOP - mil(Math.max(-59, Math.min(84, lat)))) * 57.2958;
const LATY = (y) => (2.5 * (Math.atan(Math.exp(0.8 * (TOP - y / 57.2958))) - Math.PI / 4) * 180) / Math.PI;
const DOTS = (() => {
  const c = document.createElement("canvas"); c.width = 720; c.height = 360; const g = c.getContext("2d"); g.scale(2, 2); g.fill(new Path2D(LAND));
  const px = g.getImageData(0, 0, 720, 360).data; let d = "";
  for (let y = 1; y < 183; y += 2) for (let x = 1; x < 360; x += 2) { const r = Math.round((90 - LATY(y)) * 2); if (px[(r * 720 + x * 2) * 4 + 3] > 120) d += `M${x} ${y}h0`; }
  return `<path class="land" d="${d}"/>`;
})();
const halo = (e) => `<circle class="halo" cx="${(e.lon + 180).toFixed(1)}" cy="${MY(e.lat).toFixed(1)}" r="8"/>`;

/* ---------- tooltip ---------- */
const tip = $("#tip");
addEventListener("pointermove", (e) => {
  const t = e.target.closest && e.target.closest("[data-tip]");
  tip.style.display = t ? "block" : "none";
  if (t) { tip.textContent = t.dataset.tip; tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = Math.min(e.clientY + 16, innerHeight - tip.offsetHeight - 8) + "px"; }
});

/* ---------- earthquakes ---------- */
const DAY = 864e5;
function region(x, y) {
  if (y < -60) return "Antarctica";
  if ((y < -11 && x > 110) || (y < 0 && x > 130) || (y < 0 && x < -150) || (y >= 0 && y < 22 && (x < -150 || x > 140))) return "Oceania";
  if (y > 36 && y < 72 && x > -25 && x < 45) return "Europe";
  if (y > -36 && y <= 36 && x > -20 && x < 43) return "Africa";
  if (y >= -11 && x >= 43) return y > 50 && x > 172 ? "North America" : "Asia";
  if (y > 7 && x < -52) return "North America";
  if (y <= 12 && y > -60 && x > -95 && x < -30) return "South America";
  return "Open ocean";
}
const pack = (a) => a.map(([lon, lat, dep, mag, time, place]) => ({ lon, lat, dep, mag, time, place, reg: region(lon, lat) })).sort((a, b) => b.time - a.time);
const when = (t) => new Date(t).toISOString().slice(0, 16).replace("T", " ");
async function load() {
  try {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
    const j = await (await fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_month.geojson", { signal: c.signal })).json(); clearTimeout(t);
    S.events = pack(j.features.filter((f) => f.properties.mag != null).map((f) => [...f.geometry.coordinates, f.properties.mag, f.properties.time, f.properties.place || "Unnamed location"]));
    S.live = true; S.now = Date.now(); $("#feed").textContent = "Live from USGS, " + when(j.metadata.generated) + " UTC";
  } catch (e) {
    S.events = pack(SNAPSHOT.events); S.now = SNAPSHOT.generated; $("#feed").textContent = "USGS not reachable. Showing saved data from " + when(S.now).slice(0, 10); $("#feed").className = "tag";
  }
  $("#cont").innerHTML = ["All regions", ...[...new Set(S.events.map((e) => e.reg))].sort()].map((r) => `<option>${r}</option>`).join("");
  drawMonitor(); pickPlace(139.7, 35.7, "Tokyo");
  const far = []; for (const e of S.events.slice().sort((a, b) => b.mag - a.mag)) if (far.length < 8 && far.every((f) => Math.hypot(f.lon - e.lon, f.lat - e.lat) > 25)) far.push(e);
  $("#hmap").innerHTML = $("#dmap").innerHTML = DOTS + far.map(halo).join("");
}
const bars = (rows, max) => rows.map(([k, v]) => `<div class="bar" data-tip="${esc(k)}: ${v}"><span>${esc(k)}</span><i style="width:${(100 * v) / (max || 1)}%"></i><b>${v.toLocaleString("en")}</b></div>`).join("") || '<p class="mut">No events match.</p>';
const BANDS = [["2.5 to 3.9", 0, 4], ["4.0 to 4.9", 4, 5], ["5.0 to 5.9", 5, 6], ["6.0 and above", 6, 99]];
const dots = (list) => list.slice().sort((a, b) => b.mag - a.mag).map((e) => `<circle cx="${(e.lon + 180).toFixed(1)}" cy="${MY(e.lat).toFixed(1)}" r="${Math.max(0.8, (e.mag - 2) ** 1.5 / 2.9).toFixed(2)}" class="${e === S.sel ? "sel" : ""}" data-i="${S.events.indexOf(e)}" data-tip="M ${e.mag.toFixed(1)}, ${esc(e.place)}, ${Math.round(e.dep)} km deep"/>`).join("");

/* country from the USGS place text, for example "28 km W of Liuli, Tanzania" */
const US = "Alabama,Alaska,Georgia,Illinois,Indiana,Kentucky,Maine,Missouri,Nebraska,New York,Ohio,Pennsylvania,Virginia,Arizona,Arkansas,California,CA,Colorado,Hawaii,Idaho,Kansas,Montana,Nevada,New Mexico,Oklahoma,Oregon,South Carolina,Tennessee,Texas,Utah,Washington,Wyoming,Aleutian Islands".split(",");
const LANDS = (() => {
  const o = { Turkey: "TR", Burma: "MM", "Kermadec Islands": "NZ", "South Sandwich": "GS", "Bonin Islands": "JP", "Izu Islands": "JP", "Kuril Islands": "RU", Kamchatka: "RU", "Loyalty Islands": "NC", "Easter Island": "CL", "Macquarie Island": "AU", "Andaman Islands": "IN", "Nicobar Islands": "IN", Xizang: "CN", "Timor Leste": "TL", MX: "MX", "Revilla Gigedo": "MX", Svalbard: "SJ", "Wallis and Futuna": "WF", "Mariana Islands": "MP", Galapagos: "EC", "D'Entrecasteaux": "PG", "Antigua and Barbuda": "AG", Bonaire: "BQ", "Saint Helena": "SH" };
  try { const dn = new Intl.DisplayNames(["en"], { type: "region" }), A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; for (const a of A) for (const b of A) { const c = a + b, n = dn.of(c); if (n && n !== c && !["EU", "EZ", "UN", "XA", "XB", "ZZ", "QO"].includes(c)) o[n.replace(/ \(.*\)/, "")] = c; } } catch (e) {}
  return Object.entries(o).sort((a, b) => b[0].length - a[0].length);
})();
const REGION = (() => { try { const d = new Intl.DisplayNames(["en"], { type: "region" }); return (c) => d.of(c); } catch (e) { return (c) => c; } })();
function country(e) {
  if (e.cty) return e.cty;
  const tail = e.place.split(",").pop().trim(), hit = (t) => (LANDS.find(([n]) => t.includes(n)) || [])[1];
  const c = US.includes(tail) ? "US" : hit(tail) || hit(e.place) || (US.some((u) => u.length > 2 && e.place.includes(u)) ? "US" : "");
  return (e.cty = { c, n: c === "GS" ? "South Georgia" : c ? REGION(c).replace(/ \(.*\)/, "") : e.reg });
}
const flag = (c) => (c ? `<img class="flag" src="https://flagcdn.com/w80/${c.toLowerCase()}.png" alt="" onerror="this.removeAttribute('src')">` : '<i class="flag"></i>');
const sev = (m) => (m >= 6 ? "High" : m >= 5 ? "Moderate" : "Light");
const day = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function drawMonitor() {
  $("#win").innerHTML = [[1, "24 hours"], [7, "7 days"], [30, "30 days"]].map(([d, t]) => `<button aria-pressed="${S.win === d}" data-d="${d}">${t}</button>`).join("");
  const minm = +$("#minm").value, reg = $("#cont").value;
  const base = S.events.filter((e) => e.time > S.now - S.win * DAY && e.mag >= minm), L = base.filter((e) => reg.startsWith("All") || e.reg === reg);
  const top = L.slice().sort((a, b) => b.mag - a.mag).slice(0, 5); S.top = top;
  if (!S.sel || !L.includes(S.sel)) S.sel = top[0];
  $("#map").innerHTML = DOTS + top.map(halo).join("") + dots(L);
  drawEvent();
  const rows = L.slice(0, S.all ? 30 : 5);
  $("#lt").innerHTML = rows.map((e) => `<tr><td>${e.mag.toFixed(1)}</td><td>${esc(country(e).n)}</td><td>${day(e.time)}</td><td>${esc(e.place)}</td><td class="sv-${sev(e.mag)}">${sev(e.mag)}</td></tr>`).join("") || '<tr><td colspan="5">No events match these filters.</td></tr>';
  $("#more").hidden = L.length <= 5; $("#more").textContent = S.all ? "Show less" : `Show ${Math.min(30, L.length)} events`;
  drawDonut(L); drawContinents(base);
}
function drawEvent() {
  const e = S.sel;
  $("#elist").innerHTML = S.top.map((x) => `<button aria-pressed="${x === e}" data-i="${S.events.indexOf(x)}" title="${esc(x.place)}">${flag(country(x).c)}<span>${esc(country(x).n)}</span><i>${Math.round(x.dep)} <u>km</u></i><b>${x.mag.toFixed(1)} Magnitude</b></button>`).join("");
  document.querySelectorAll("#map .sel").forEach((c) => c.classList.remove("sel")); const c = e && $(`#map [data-i="${S.events.indexOf(e)}"]`); if (c) c.classList.add("sel");
  $("#evt").innerHTML = e ? `<b>M ${e.mag.toFixed(1)}</b>, ${esc(e.place)}<br><span class="mut">${when(e.time)} UTC, ${Math.round(e.dep)} km deep.</span> <a href="#damage">Assess damage</a>` : "No events match these filters. Try a lower magnitude or a longer window.";
}
$("#elist").onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) { S.sel = S.events[+b.dataset.i]; drawEvent(); const n = $(`#elist [data-i="${b.dataset.i}"]`); if (n) n.focus(); } };
$("#more").onclick = () => { S.all = !S.all; drawMonitor(); };

/* donut and continent bars */
const DB = [["5.0 - 5.24", 5, 5.25, "#0a7bff"], ["5.25 - 5.49", 5.25, 5.5, "#c29700"], ["5.50 - 5.74", 5.5, 5.75, "#ea1b35"], ["5.75 and above", 5.75, 99, "#56f5a8"]];
function drawDonut(L) {
  const n = DB.map(([, lo, hi]) => L.filter((e) => e.mag >= lo && e.mag < hi).length), t = n.reduce((a, b) => a + b, 0), C = 2 * Math.PI * 71; let at = 0;
  const arc = [0, 1, 2, 3].map((i) => { const f = t ? n[i] / t : 0, r = f ? `<circle r="71" fill="none" stroke="${DB[i][3]}" stroke-width="35" stroke-dasharray="${Math.max(0, f * C - (f < 1 ? 2 : 0))} ${C}" stroke-dashoffset="${-at * C}" data-tip="${DB[i][0]}: ${n[i]} of ${t}"/>` : ""; at += f; return r; }).join("");
  $("#donut").innerHTML = `<div class="dn"><ul>${DB.map((b, i) => `<li><i style="background:${b[3]}"></i>${b[0]}<small>${n[i]} event${n[i] === 1 ? "" : "s"}</small></li>`).join("")}</ul><svg viewBox="-90 -90 180 180" role="img" aria-label="${t} events of magnitude 5 and above"><g transform="rotate(-90)">${t ? "" : '<circle r="71" fill="none" stroke="#474e56" stroke-width="35"/>'}${arc}</g><text text-anchor="middle" y="4" fill="#fff" font-size="30" font-weight="600">${t}</text><text text-anchor="middle" y="24" fill="#b9b9b9" font-size="12">M 5 and above</text></svg></div>`;
}
const CC = { Africa: "#aa7dfe", "South America": "#56f5a8", Europe: "#dc4647", Asia: "#c29700", Oceania: "#4ae3e1", "North America": "#0a7bff" };
function drawContinents(base) {
  const n = {}; base.forEach((e) => (n[e.reg] = (n[e.reg] || 0) + 1)); const t = base.length || 1, rows = [...Object.keys(CC), "Open ocean"], m = Math.max(1, ...Object.values(n));
  $("#bc").innerHTML = rows.map((r) => `<div class="cb" data-tip="${r}: ${n[r] || 0} events"><i style="width:${(70 * (n[r] || 0)) / m}%;background:${CC[r] || "#8a8f96"}"></i>${r} ${Math.round((100 * (n[r] || 0)) / t)} %</div>`).join("") + '<p class="mut sm">Continents are estimated from coordinates.</p>';
}

/* monthly charts: real USGS counts saved in data/demo-data.js */
const MT = MONTHS.t, fmt = (v) => v.toLocaleString("en");
function frame(w, h, max, step, x0) {
  const x1 = w - 8, y0 = h - 34, y1 = 12, Y = (v) => y0 - ((y0 - y1) * v) / max, bw = (x1 - x0) / 12, X = (i) => x0 + bw * (i + 0.5); let g = "";
  for (let v = 0; v <= max; v += step) g += `<line class="gl" x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${x0 - 10}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  return { Y, X, bw, y0, y1, g: g + MT.map((m, i) => `<text x="${X(i)}" y="${h - 10}" text-anchor="middle">${m}</text>`).join(""), hit: (tip) => MT.map((m, i) => `<rect class="hit" x="${X(i) - bw / 2}" width="${bw}" y="${y1}" height="${y0 - y1}" data-tip="${m}\n${tip(i)}"/>`).join("") };
}
const key = (a) => `<div class="legend">${a.map(([t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join("")}</div>`;
(() => {
  const st = [["4.0 to 4.4", "#33cb38", "m4"], ["4.5 to 4.9", "#fca500", "m45"], ["5.0 and above", "#d7173c", "m5"]], a = frame(411, 270, 1800, 600, 44);
  $("#c1").innerHTML = `<svg viewBox="0 0 411 270" role="img" aria-label="Stacked monthly counts by magnitude">${a.g}${MT.map((_, i) => { let v = 0; return st.map(([, c, k]) => { const y = a.Y(v), t = a.Y((v += MONTHS[k][i])); return `<rect x="${a.X(i) - 4}" width="8" rx="3.500" y="${t + 1}" height="${Math.max(2, y - t - 1)}" fill="${c}"/>`; }).join(""); }).join("")}${a.hit((i) => st.map(([n, , k]) => `${n}: ${fmt(MONTHS[k][i])}`).join("\n"))}</svg>` + key(st);
  const ln = [["Up to 70 km", "#e58483", "shallow"], ["70 to 300 km", "#9a8be0", "mid"], ["Over 300 km", "#5be3a0", "deep"]], b = frame(411, 270, 1500, 500, 44);
  $("#c2").innerHTML = `<svg viewBox="0 0 411 270" role="img" aria-label="Monthly counts by depth">${b.g}${ln.map(([, c, k]) => `<polyline fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" points="${MONTHS[k].map((v, i) => b.X(i) + "," + b.Y(v)).join(" ")}"/>`).join("")}${b.hit((i) => ln.map(([n, , k]) => `${n}: ${fmt(MONTHS[k][i])}`).join("\n"))}</svg>` + key(ln);
  const c = frame(886, 300, 2000, 500, 48), pts = MONTHS.all.map((v, i) => c.X(i) + "," + c.Y(v)).join(" ");
  $("#c3").innerHTML = `<svg viewBox="0 0 886 300" role="img" aria-label="Monthly counts of all earthquakes of magnitude 4 and above"><defs><linearGradient id="ar" x2="0" y2="1"><stop stop-color="#3f8fd6"/><stop offset="1" stop-color="#3f8fd6" stop-opacity=".04"/></linearGradient></defs><polygon fill="url(#ar)" points="${c.X(0)},${c.y0} ${pts} ${c.X(11)},${c.y0}"/>${c.g}<polyline fill="none" stroke="#5ba6e6" stroke-width="2" points="${pts}"/>${c.hit((i) => fmt(MONTHS.all[i]) + " earthquakes")}</svg>`;
})();
$("#upimg").onclick = () => { S.pair = 2; S.ran = false; S.mode = 0; drawDamage(); location.hash = "damage"; };
$("#win").onclick = (e) => { if (e.target.dataset.d) { S.win = +e.target.dataset.d; drawMonitor(); } };
$("#cont").onchange = $("#minm").onchange = drawMonitor;
$("#map").onclick = (e) => { if (e.target.dataset.i) { S.sel = S.events[+e.target.dataset.i]; drawEvent(); } };

/* ---------- damage assessment ---------- */
const PAIRS = [
  { t: "Wildfire neighbourhood", s: "Real prediction from our model", th: "img/fire-after.jpg", a: "img/fire-before.jpg", b: "img/fire-after.jpg", p: "img/fire-after-prediction.jpg", pl: "Model prediction" },
  { t: "Hurricane Florence", s: "Human labels, for reference", th: "img/florence-after.jpg", a: "img/florence-before.jpg", b: "img/florence-after.jpg", p: "img/florence-labels.jpg", pl: "Human labels" },
  { t: "Your own images", s: "Compare only, not scored", up: true }];
const STEPS = ["Scale pixels and normalise each colour channel", "Cut both images into 256 × 256 tiles", "Encode both tiles with the same U-Net", "Subtract the features at five levels", "Decode the difference into 5 classes per pixel", "Join the tiles into one damage map"];
const CLS = { 1: ["No damage", "--none"], 2: ["Minor damage", "--minor"], 3: ["Major damage", "--major"], 4: ["Destroyed", "--destroyed"] };
const nNone = REGIONS.filter((r) => r[0] === 1), nDest = REGIONS.filter((r) => r[0] === 4), area = (a) => a.reduce((x, r) => x + r[5], 0);
const destShare = Math.round((100 * area(nDest)) / (area(nDest) + area(nNone)));
const ZN = ["North-west", "North", "North-east", "West", "Centre", "East", "South-west", "South", "South-east"];
const ZONES = ZN.map((name, i) => { const inz = (r) => Math.floor((r[2] + r[4] / 2) / 200) * 3 + Math.floor((r[1] + r[3] / 2) / 200) === i; const d = nDest.filter(inz).length, n = nNone.filter(inz).length; return { i, name, d, all: d + n }; });
const PRIORITY = ZONES.filter((z) => z.d).sort((a, b) => b.d - a.d);
$("#tiles").innerHTML = "<i></i>".repeat(16);
function drawDamage() {
  const P = PAIRS[S.pair], scored = !P.up;
  $("#picks").innerHTML = PAIRS.map((p, i) => `<button class="pick" aria-pressed="${i === S.pair}" data-p="${i}">${p.th ? `<img src="${p.th}" alt="">` : '<b class="ph" aria-hidden="true">+</b>'}<div><b>${p.t}</b><span>${p.s}</span></div></button>`).join("");
  $("#up").hidden = scored;
  const modes = [["Before and after", P.up ? S.urls[0] : P.a, P.up ? S.urls[1] : P.b, "Before", "After"]];
  if (scored && S.ran) modes.push([`After and ${P.pl.toLowerCase()}`, P.b, P.p, "After", P.pl], [`Before and ${P.pl.toLowerCase()}`, P.a, P.p, "Before", P.pl]);
  S.mode = Math.min(S.mode, modes.length - 1); const m = modes[S.mode];
  $("#mode").innerHTML = modes.map((x, i) => `<button aria-pressed="${i === S.mode}" data-m="${i}">${x[0]}</button>`).join("");
  [[".a", m[1], m[3]], [".b", m[2], m[4]]].forEach(([q, src, alt]) => { const im = $("#cmp " + q); im.hidden = !src; if (src) im.src = src; im.alt = alt + " image"; });
  $("#la").textContent = m[3]; $("#lb").textContent = m[4]; $("#run").disabled = !scored; $("#hot").innerHTML = "";
  $("#leg").innerHTML = S.ran && scored ? Object.values(CLS).map(([t, c]) => `<span><i style="background:var(${c})"></i>${t}</span>`).join("") : "";
  if (!S.busy) $("#steps").innerHTML = STEPS.map((s) => `<li class="${S.ran && scored ? "ok" : ""}">${s}</li>`).join("");
  $("#res").innerHTML = P.up ? "<h3>No score for uploaded images</h3><p class='mut' style='margin-top:6px'>Use the slider to compare them yourself. To score new images, run the notebooks in the repository with a trained checkpoint.</p>"
    : !S.ran ? "<h3>Result</h3><p class='mut' style='margin-top:6px'>Run the assessment to see the damage map.</p>"
    : S.pair === 0 ? `<h3>Result</h3><div class="facts" style="margin:12px 0"><div><b>${nDest.length}</b><span>areas marked destroyed</span></div><div><b>${nNone.length}</b><span>areas with no damage</span></div></div>
      <div class="sbar" role="img" aria-label="${destShare}% of building area destroyed"><i style="flex:${destShare};background:var(--destroyed)" data-tip="Destroyed: ${destShare}% of building area"></i><i style="flex:${100 - destShare};background:var(--none)" data-tip="No damage: ${100 - destShare}% of building area"></i></div>
      <p class="sm"><b>${destShare}%</b> of the detected building area is destroyed.</p>
      <h3 style="margin:16px 0 4px">Go here first</h3><table><tbody>${PRIORITY.slice(0, 3).map((z) => `<tr data-z="${z.i}"><td>${z.name}</td><td class="n">${z.d} of ${z.all} areas destroyed</td></tr>`).join("")}</tbody></table>
      <p class="mut sm" style="margin:10px 0 14px">Counted from the colours in the saved prediction image. Touching buildings count as one area.</p><a class="btn p" href="#report">Add to report</a>`
    : `<h3>Reference labels</h3><p class="mut" style="margin-top:6px">This tile shows the labels people drew for the xBD dataset: almost every building survived. The model learns by comparing its output with labels like these. No model score is shown for this tile.</p>`;
}
$("#picks").onclick = (e) => { const b = e.target.closest("[data-p]"); if (b && !S.busy) { S.pair = +b.dataset.p; S.ran = false; S.mode = 0; drawDamage(); } };
$("#mode").onclick = (e) => { if (e.target.dataset.m) { S.mode = +e.target.dataset.m; drawDamage(); } };
$("#rng").oninput = (e) => $("#cmp").style.setProperty("--x", e.target.value + "%");
$("#res").onpointerover = (e) => { const r = e.target.closest("[data-z]"); if (!r) return; const i = +r.dataset.z; $("#hot").innerHTML = `<rect x="${(i % 3) * 200 + 3}" y="${Math.floor(i / 3) * 200 + 3}" width="194" height="194" fill="none" stroke="#fff" stroke-width="5"/>`; };
$("#res").onpointerleave = () => ($("#hot").innerHTML = "");
["#f0", "#f1"].forEach((q, i) => ($(q).onchange = (e) => { const f = e.target.files[0]; if (f && f.type.startsWith("image/")) { if (S.urls[i]) URL.revokeObjectURL(S.urls[i]); S.urls[i] = URL.createObjectURL(f); drawDamage(); } }));
const wait = (ms) => new Promise((r) => setTimeout(r, window.TOUR_FAST || matchMedia("(prefers-reduced-motion:reduce)").matches ? 30 : ms));
$("#run").onclick = async () => {
  if (S.busy) return; S.busy = true; S.ran = false; S.mode = 0; drawDamage(); $("#run").disabled = true;
  const li = [...document.querySelectorAll("#steps li")], T = $("#tiles");
  for (let i = 0; i < li.length; i++) {
    li[i].className = "now"; if (i === 1) T.hidden = false;
    if (i === 2 || i === 4) for (const t of T.children) { t.className = "on"; await wait(45); t.className = ""; } else await wait(550);
    li[i].className = "ok";
  }
  T.hidden = true; S.busy = false; S.ran = true; S.mode = 1; drawDamage();
};

/* ---------- network explorer: shapes and parameters measured from src/model/end_to_end_Siam_UNet.py ---------- */
const enc = (n, i, o, s, p) => ({ n: `Encoder ${n}`, ch: o, s, p, op: "Two 3×3 convolutions, each with batch norm and ReLU", io: `${i} × ${n > 1 ? s * 2 + " × " + s * 2 + ", pooled to " + s : s + " × " + s}`, why: n === 1 ? "Finds edges, corners and colour changes at full resolution." : n < 4 ? "Halves the image and doubles the channels, so each value describes a larger area." : "Sees whole roofs and their surroundings.", code: `self.encoder${n} = _block(${i}, ${o})\n\nx = self.encoder${n}(${n > 1 ? "self.pool" + (n - 1) + "(x)" : "x"})` });
const dec = (n, i, o, s, p) => ({ n: `Decoder ${n}`, ch: o, s, p, op: "2×2 up-convolution, skip connection, two 3×3 convolutions", io: `${i} × ${s / 2} × ${s / 2}`, why: `Doubles the resolution and joins the matching encoder ${n} features, so building outlines stay sharp.`, code: `x = self.upconv${n}(x)                 # ${i} to ${o} channels\nx = torch.cat((x, enc${n}), dim=1)    # skip connection\nx = self.decoder${n}(x)                # ${o * 2} to ${o}` });
const dmg = (n, i, o, s, p) => ({ d: 1, n: `Difference ${n}`, ch: o, s, p, op: "Subtract, join, two 3×3 convolutions", io: `${i} × ${s / 2} × ${s / 2}`, why: `Takes encoder ${n} features after minus before. Unchanged buildings cancel out; what is left is change.`, code: `diff = enc${n}_after - enc${n}_before\nx = self.upconv${n}_c(x)\nx = torch.cat((diff, x), dim=1)\nx = self.conv${n}_c(x)                 # ${o} channels out` });
const U = [
  { n: "Input tile", ch: 3, s: 256, p: 0, op: "Normalised RGB tile", io: "256 × 256 pixels", why: "Both images are scaled to 0–1, then normalised with the mean and standard deviation of each channel.", code: "x = TF.to_tensor(img)\nx = normalize(mean, std)(x)" },
  enc(1, 3, 16, 256, 2800), enc(2, 16, 32, 128, 13952), enc(3, 32, 64, 64, 55552), enc(4, 64, 128, 32, 221696),
  { n: "Bottleneck", ch: 256, s: 16, p: 885760, op: "Two 3×3 convolutions at the smallest size", io: "128 × 32 × 32, pooled to 16", why: "The most abstract view of the tile: 256 channels on a 16 × 16 grid.", code: "self.bottleneck = _block(128, 256)\n\nb = self.bottleneck(self.pool4(enc4))" },
  dec(4, 256, 128, 32, 574080), dec(3, 128, 64, 64, 143680), dec(2, 64, 32, 128, 36000), dec(1, 32, 16, 256, 9040),
  { n: "Building mask", ch: 2, s: 256, p: 34, op: "1×1 convolution", io: "16 × 256 × 256", why: "Labels every pixel: background or building.", code: "self.conv_s = nn.Conv2d(16, 2, kernel_size=1)" }];
const C = { 5: { d: 1, n: "First difference", ch: 256, s: 16, p: 0, op: "Subtract the two bottlenecks", io: "Two maps of 256 × 16 × 16", why: "The damage branch starts here, from what changed between the two images.", code: "x = bottleneck_after - bottleneck_before" }, 6: dmg(4, 256, 256, 32, 1311872), 7: dmg(3, 256, 128, 64, 361024), 8: dmg(2, 128, 64, 128, 90400), 9: dmg(1, 64, 32, 256, 22672), 10: { d: 1, n: "Damage map", ch: 5, s: 256, p: 165, op: "1×1 convolution", io: "32 × 256 × 256", why: "Labels every pixel: background, no damage, minor, major or destroyed.", code: "self.conv_c = nn.Conv2d(32, 5, kernel_size=1)" } };
const lay = (L, k) => `<button class="ly ${L.d ? "dmg" : ""}" data-k="${k}" aria-pressed="false"><b>${L.n}</b><i style="width:${Math.max(6, (100 * Math.log2(L.ch + 1)) / 8)}%"></i><span>${L.ch} × ${L.s} × ${L.s}</span></button>`;
$("#net").innerHTML = '<div class="h">Before image<small>U-Net</small></div><div class="h">Damage branch<small>learns from the difference</small></div><div class="h">After image<small>same U-Net, same weights</small></div>' + U.map((L, i) => lay(L, "a" + i) + (C[i] ? lay(C[i], "c" + i) : '<div class="gap"></div>') + lay(L, "b" + i)).join("");
function layer(k) {
  const i = +k.slice(1), L = k[0] === "c" ? C[i] : U[i];
  document.querySelectorAll(".ly").forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === k));
  $("#ld").innerHTML = `<p class="mut sm">${k[0] === "c" ? "Damage branch" : "Shared U-Net"}</p><h3 style="font-size:20px;margin:2px 0 8px">${L.n}</h3><p>${L.why}</p><dl><dt>Operation</dt><dd>${L.op}</dd><dt>Input</dt><dd>${L.io}</dd><dt>Output</dt><dd>${L.ch} × ${L.s} × ${L.s}</dd><dt>Parameters</dt><dd>${L.p.toLocaleString("en")}</dd></dl><pre>${esc(L.code)}</pre><p class="mut sm" style="margin-top:12px">Whole network: 3,728,727 parameters in 36 convolution layers. The two U-Net columns share their weights, so they count once.</p>`;
}
$("#net").onclick = (e) => { const b = e.target.closest(".ly"); if (b) layer(b.dataset.k); };
$("#play").onclick = async () => { $("#play").disabled = true; for (let i = 0; i < U.length; i++) { const set = document.querySelectorAll(`[data-k="a${i}"],[data-k="b${i}"],[data-k="c${i}"]`); set.forEach((x) => x.classList.add("lit")); layer(C[i] ? "c" + i : "b" + i); await wait(750); set.forEach((x) => x.classList.remove("lit")); } $("#play").disabled = false; };

/* ---------- building risk: simple demonstration rules ---------- */
const GR = { 1: ["Grade 1", "No damage or minor damage. Safe to live in, may need small repairs.", "--none"], 2: ["Grade 2", "Major damage. Not safe until it has major repairs.", "--minor"], 3: ["Grade 3", "Completely damaged. Needs to be rebuilt.", "--destroyed"] };
function score(b) { const s = +b.mat + +b.fnd + +b.roof + Math.min(+b.age, 100) / 60 + Math.max(0, b.fl - 1) * 0.25, g = s < 2 ? 1 : s < 4 ? 2 : 3, k = { 1: 1, 2: 0.8, 3: 0.35 }[g]; return { g, ht: Math.round(b.ht * k), fl: g === 1 ? +b.fl : Math.max(g === 3 ? 0 : 1, Math.round(b.fl * k)) }; }
const chip = (g) => `<i class="dot" style="background:var(${GR[g][2]})"></i>${GR[g][0]}`;
function drawRisk() {
  const b = Object.fromEntries(new FormData($("#rf"))); if (!(b.age >= 0 && b.fl >= 1 && b.ht > 0)) { $("#ro").innerHTML = "<p>Enter an age, at least 1 floor and a height.</p>"; return; }
  const r = score(b); $("#ro").innerHTML = `<p class="mut sm">Step 1: damage grade</p><p class="grade">${chip(r.g)}</p><p>${GR[r.g][1]}</p><dl style="margin-top:16px"><dt>Step 2: height after</dt><dd>${r.ht} ft of ${esc(b.ht)} ft</dd><dt>Step 3: floors after</dt><dd>${r.fl} of ${esc(b.fl)}</dd></dl>`;
}
$("#rf").oninput = drawRisk; $("#rf").onsubmit = (e) => e.preventDefault();
const SAMPLE = [["B-101", "Mud and stone", 3, 1, 0.5, 45, 3, 20], ["B-102", "Reinforced concrete", 0.4, 0, 0, 8, 4, 42], ["B-103", "Adobe", 2.4, 1, 0.2, 60, 2, 15], ["B-104", "Cement and brick", 1.5, 0.5, 0, 15, 2, 19], ["B-105", "Timber", 1.2, 0.5, 0.2, 25, 2, 16], ["B-106", "Mud and stone", 3, 1, 0.5, 12, 2, 16], ["B-107", "Cement and brick", 1.5, 0.5, 0.5, 35, 3, 27], ["B-108", "Reinforced concrete", 0.4, 0, 0, 20, 3, 30]];
const cell = (v) => (/[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v), csvHref = (rows) => "data:text/csv;charset=utf-8," + encodeURIComponent(rows.map((r) => r.map(cell).join(",")).join("\n"));
function scoreAll(list, title) {
  S.risk = list.map((b) => ({ ...b, r: score(b) })); S.riskOf = title;
  const rows = [["building", "structure", "age", "floors_before", "height_before_ft", "grade", "height_after_ft", "floors_after"], ...S.risk.map((b) => [b.id, b.m, b.age, b.fl, b.ht, b.r.g, b.r.ht, b.r.fl])];
  $("#rt").hidden = false; $("#rt").innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:8px"><h3>${title}</h3><a class="btn" download="building-risk.csv" href="${csvHref(rows)}">Download CSV</a></div><div class="scroll"><table><thead><tr><th>Building</th><th>Structure</th><th class="n">Age</th><th>Damage grade</th><th class="n">Height after</th><th class="n">Floors after</th></tr></thead><tbody>${S.risk.map((b) => `<tr><td>${esc(b.id)}</td><td>${esc(b.m)}</td><td class="n">${b.age}</td><td>${chip(b.r.g)}</td><td class="n">${b.r.ht} of ${b.ht} ft</td><td class="n">${b.r.fl} of ${b.fl}</td></tr>`).join("")}</tbody></table></div>`;
}
const sample = () => scoreAll(SAMPLE.map(([id, m, mat, fnd, roof, age, fl, ht]) => ({ id, m, mat, fnd, roof, age, fl, ht })), "Sample buildings");
$("#csv").onclick = () => { sample(); $("#rt").scrollIntoView({ block: "nearest" }); };
/* building file: building,structure,foundation,roof,age,floors,height_ft */
const HEAD = ["building", "structure", "foundation", "roof", "age", "floors", "height_ft"];
$("#btpl").href = csvHref([HEAD, ["A-1", "Mud and stone", "Mud", "Heavy tile", 40, 2, 17], ["A-2", "Reinforced concrete", "Concrete", "Concrete", 10, 5, 52], ["A-3", "Cement and brick", "Cement and stone", "Timber", 25, 3, 28]]);
const pick = (t, a) => { const h = a.find(([k]) => k.test(t)); return h ? h[1] : null; };
function readBuildings(text) {
  const [h, ...rows] = text.replace(/^\ufeff/, "").split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(/[,;]/).map((c) => c.trim().replace(/^"|"$/g, "")));
  if (!h) return "The file is empty."; const at = HEAD.map((k) => h.findIndex((c) => c.toLowerCase() === k)), miss = HEAD.filter((_, i) => at[i] < 0);
  if (miss.length) return "Missing column: " + miss.join(", ") + ".";
  const out = [];
  for (const [n, r] of rows.slice(0, 200).entries()) {
    const [id, m, f, ro, age, fl, ht] = at.map((i) => r[i] || ""), mat = pick(m, [[/concrete/i, 0.4], [/timber|wood/i, 1.2], [/cement|brick/i, 1.5], [/adobe/i, 2.4], [/mud|stone/i, 3]]);
    if (mat == null || age === "" || !(+age >= 0) || !(+fl >= 1) || !(+ht > 0)) return `Line ${n + 2} is not clear. Check its structure, age, floors and height.`;
    out.push({ id: id.slice(0, 30), m: m.slice(0, 40), mat, fnd: pick(f, [[/concrete/i, 0], [/cement/i, 0.5]]) ?? 1, roof: pick(ro, [[/concrete/i, 0], [/bamboo|timber|light/i, 0.2]]) ?? 0.5, age: +age, fl: Math.round(+fl), ht: +ht });
  }
  return out.length ? out : "The file has no buildings.";
}
$("#bcsv").onchange = (e) => ($("#bname").textContent = e.target.files[0] ? e.target.files[0].name : "Upload");
$("#bf").onsubmit = async (e) => {
  e.preventDefault(); const f = $("#bcsv").files[0];
  if (f) { const r = f.size > 1e6 ? "The file is larger than 1 MB." : readBuildings(await f.text()); if (typeof r === "string") { $("#bmsg").textContent = r; return; } scoreAll(r, "Your buildings"); } else sample();
  location.hash = "risk"; setTimeout(() => $("#rt").scrollIntoView({ block: "center" }), 60);
};

/* ---------- magnitude range from nearby events ---------- */
const CITY = [["Tokyo", 139.7, 35.7], ["Kathmandu", 85.3, 27.7], ["Istanbul", 29, 41], ["Cairo", 31.2, 30], ["San Francisco", -122.4, 37.8], ["Santiago", -70.7, -33.4], ["Athens", 23.7, 38], ["Jakarta", 106.8, -6.2], ["Manila", 121, 14.6], ["Mexico City", -99.1, 19.4], ["Lima", -77, -12], ["Wellington", 174.8, -41.3]];
$("#cities").innerHTML = CITY.map((c, i) => `<button class="btn" data-c="${i}">${c[0]}</button>`).join("");
const km = (a, b, c, d) => { const r = Math.PI / 180, h = Math.sin(((d - b) * r) / 2) ** 2 + Math.cos(b * r) * Math.cos(d * r) * Math.sin(((c - a) * r) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
function pickPlace(x, y, name) {
  const R = 1000, near = S.events.filter((e) => km(x, y, e.lon, e.lat) < R), rows = BANDS.map(([k, lo, hi]) => [k, near.filter((e) => e.mag >= lo && e.mag < hi).length]), best = rows.reduce((a, r) => (r[1] > a[1] ? r : a));
  const deps = near.map((e) => e.dep).sort((a, b) => a - b), max = near.reduce((a, e) => Math.max(a, e.mag), 0);
  S.place = { name: name || `${y.toFixed(1)}, ${x.toFixed(1)}`, n: near.length, best, max };
  $("#map2").innerHTML = `${DOTS}${dots(near)}<circle class="pin" style="fill:none" cx="${x + 180}" cy="${MY(y)}" r="5"/>`;
  $("#mo").innerHTML = `<p class="mut sm">Within 1,000 km, last 30 days</p><h3 style="font-size:20px;margin:2px 0 10px">${esc(S.place.name)}</h3>` + (near.length ? `<p>Most common range: <b>${best[0]}</b>, in ${best[1]} of ${near.length} events.</p><div class="bars">${bars(rows, best[1])}</div><dl style="margin-top:16px"><dt>Strongest</dt><dd>M ${max.toFixed(1)}</dd><dt>Typical depth</dt><dd>${Math.round(deps[deps.length >> 1])} km</dd></dl>` : "<p>No events of magnitude 2.5 or above were recorded near here in the last 30 days.</p>");
}
$("#cities").onclick = (e) => { const c = CITY[e.target.dataset.c]; if (c) pickPlace(c[1], c[2], c[0]); };
$("#map2").onclick = (e) => { const m = $("#map2"), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.getScreenCTM().inverse()); pickPlace(p.x - 180, LATY(p.y)); };

$("#cl").innerHTML = CITY.map((c) => `<option value="${c[0]}">`).join("");
$("#pf").onsubmit = (e) => { e.preventDefault(); const q = $("#place").value.trim().toLowerCase(), c = q && CITY.find((x) => x[0].toLowerCase().startsWith(q)); if (c) { $("#pm").textContent = "Not for emergency use"; pickPlace(c[1], c[2], c[0]); location.hash = "magnitude"; } else $("#pm").textContent = "Try one of these: " + CITY.map((x) => x[0]).join(", ") + "."; };

/* ---------- report ---------- */
function drawReport() {
  const e = S.sel, done = S.ran && S.pair === 0, g = S.risk && [1, 2, 3].map((k) => S.risk.filter((b) => b.r.g === k).length);
  const need = (t, h, l) => `<p class="mut">${t} <a class="noprint" href="#${h}">${l}</a></p>`;
  $("#rep").innerHTML = `<div><p class="mut sm">Prototype report, ${when(Date.now())} UTC</p><h2>Situation report</h2></div>
  <div><h3>1. Event</h3>${e ? `<p><b>M ${e.mag.toFixed(1)}, ${esc(e.place)}</b></p><p class="mut">${when(e.time)} UTC, ${Math.round(e.dep)} km deep. Source: USGS${S.live ? "" : " (saved data)"}.</p>` : need("No event chosen yet.", "monitor", "Open the dashboard")}</div>
  <div><h3>2. Damage from satellite images</h3>${done ? `<div class="grid g2"><div class="zones" role="img" aria-label="Areas marked destroyed in each of nine zones">${ZONES.map((z) => `<i style="background:rgba(224,51,156,${z.d ? 0.3 + (0.45 * z.d) / PRIORITY[0].d : 0})">${z.d || ""}</i>`).join("")}</div><div><p><b>${nDest.length}</b> areas marked destroyed and <b>${nNone.length}</b> with no damage. About <b>${destShare}%</b> of building area is lost.</p><p class="mut sm" style="margin-top:8px">Sample imagery of a wildfire neighbourhood from xBD. It does not show the event above.</p></div></div><h3 style="margin-top:20px">3. Where to go first</h3><table><thead><tr><th>Priority</th><th>Zone</th><th class="n">Destroyed areas</th><th class="n">All areas</th></tr></thead><tbody>${PRIORITY.map((z, i) => `<tr><td>${i + 1}</td><td>${z.name}</td><td class="n">${z.d}</td><td class="n">${z.all}</td></tr>`).join("")}</tbody></table>` : need("No damage map yet.", "damage", "Run the wildfire assessment")}</div>
  <div><h3>4. Building risk</h3>${g ? `<p>${S.risk.length} ${S.riskOf === "Your buildings" ? "buildings from your file" : "sample buildings"}: ${g[0]} in grade 1, ${g[1]} in grade 2, ${g[2]} in grade 3.</p><p class="mut">Inspect first: ${esc(S.risk.filter((b) => b.r.g === 3).map((b) => b.id).join(", ")) || "none"}. Demonstration rules.</p>` : need("No buildings scored yet.", "risk", "Score the sample buildings")}</div>
  <div><h3>5. Recent activity nearby</h3>${S.place ? (S.place.n ? `<p>${esc(S.place.name)}: ${S.place.n} events within 1,000 km in 30 days, mostly magnitude ${S.place.best[0]}. Strongest M ${S.place.max.toFixed(1)}.</p>` : `<p>${esc(S.place.name)}: no recent events nearby.</p>`) : ""}</div>
  <p class="mut sm">A model prediction helps decide where to look first. People on the ground confirm the damage.</p>`;
}

if (new URLSearchParams(location.search).has("demo")) { S.ran = true; S.mode = 1; } // ?demo opens the finished assessment
serve(0); drawDamage(); layer("c5"); drawRisk(); go(); load();
