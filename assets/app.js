{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), root = document.body.dataset.root;

// Menu panel on phones and tablets
const menu = $("#menu"), burger = $(".burger");
const toggle = on => { menu.classList.toggle("open", on); burger.setAttribute("aria-expanded", on); burger.textContent = on ? "Close" : "Menu"; };
burger.addEventListener("click", () => toggle(!menu.classList.contains("open")));
addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("open")) { toggle(false); burger.focus(); } });
addEventListener("click", e => { if (menu.classList.contains("open") && !e.target.closest("header")) toggle(false); });
$("header").addEventListener("focusout", e => { if (e.relatedTarget && !e.relatedTarget.closest("header")) toggle(false); });

// Search: the index is downloaded only when search is first opened
const dlg = $("#finder"), q = $("#q"), hits = $("#hits");
const draw = () => {
  const words = norm(q.value).split(/\s+/).filter(Boolean), all = window.INDEX;
  if (!all) { hits.textContent = "Loading…"; return; }
  const list = (words.length ? all.filter(e => { const t = norm(e.join(" ")); return words.every(w => t.includes(w)); }) : all.slice(0, 6)).slice(0, 25);
  hits.replaceChildren(...list.map(([t, d, u]) => { const a = document.createElement("a"), b = document.createElement("b"), s = document.createElement("span"); a.href = /^https?:/.test(u) ? u : root + u; b.textContent = t; s.textContent = d; a.append(b, s); return a; }));
  if (!list.length) hits.textContent = "Nothing matches that. Try a name, a place or a topic.";
};
const open = () => { if (dlg.open) return; toggle(false); dlg.showModal(); q.select(); draw();
  if (!window.INDEX && !$("#ix")) { const s = document.createElement("script"); s.id = "ix"; s.src = root + "assets/search.js"; s.onload = draw; s.onerror = () => { s.remove(); hits.textContent = "Search could not load. Check your connection and try again."; }; document.head.append(s); } };
$$("[data-find]").forEach(b => b.addEventListener("click", open));
q.addEventListener("input", draw);
$("form", dlg).addEventListener("submit", e => { if (e.submitter?.value === "close" && document.activeElement !== q) return; e.preventDefault(); $("a", hits)?.click(); });
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
addEventListener("keydown", e => { if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); open(); } });

// Front page slides: swipe, arrows, dots, and a pause button for the automatic change
const track = $(".slides");
if (track) {
  const all = $$(".slide"), dots = $$("[data-go]"), play = $("[data-play]"), box = track.parentElement, calm = matchMedia("(prefers-reduced-motion:reduce)");
  let at = 0, on = !calm.matches, hold = false, last = Date.now(), rest;
  const mark = i => { if (i === at || !all[i]) return; at = i; last = Date.now();
    all.forEach((s, n) => s.classList.toggle("on", n === i)); dots.forEach((d, n) => n === i ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current")); };
  const go = n => { const i = (n + all.length) % all.length; mark(i); track.scrollTo({ left: i * track.clientWidth, behavior: calm.matches ? "auto" : "smooth" }); };
  const label = () => { play.setAttribute("aria-label", on ? "Pause slides" : "Play slides"); $("path", play).setAttribute("d", on ? "M8 6v12M16 6v12" : "M8 5v14l11-7z"); };
  track.addEventListener("scroll", () => { clearTimeout(rest); rest = setTimeout(() => mark(Math.round(track.scrollLeft / track.clientWidth)), 150); }, { passive: true }); // after a swipe settles
  addEventListener("resize", () => track.scrollTo({ left: at * track.clientWidth, behavior: "auto" }));
  $(".arr.p").addEventListener("click", () => go(at - 1)); $(".arr.n").addEventListener("click", () => go(at + 1));
  dots.forEach((d, i) => d.addEventListener("click", () => go(i)));
  play.addEventListener("click", () => { on = !on; last = Date.now(); label(); });
  box.addEventListener("pointerenter", e => { hold = e.pointerType === "mouse"; }); box.addEventListener("pointerleave", () => { hold = false; last = Date.now(); });
  setInterval(() => { if (!on || hold || document.hidden || (box.contains(document.activeElement) && document.activeElement !== play)) { last = Date.now(); return; } if (Date.now() - last > 7000) { last = Date.now(); go(at + 1); } }, 500);
  label();
}

// Wire filters, kept in the address so a view can be shared
const wf = $("#wf");
if (wf) {
  const f = wf.elements, rows = $$("#wl li"), p = new URLSearchParams(location.search);
  f.q.value = p.get("q") ?? ""; f.src.value = p.get("src") ?? ""; if (f.src.selectedIndex < 0) f.src.value = "";
  const run = () => { const w = norm(f.q.value.trim()); let n = 0;
    for (const r of rows) { const ok = (!w || norm(r.textContent).includes(w)) && (!f.src.value || r.dataset.src === f.src.value); r.hidden = !ok; n += ok; }
    $("#count").textContent = n ? `${n} headline${n === 1 ? "" : "s"}` : "No headlines match. Clear a filter to see more.";
    const s = new URLSearchParams(); if (w) s.set("q", f.q.value.trim()); if (f.src.value) s.set("src", f.src.value);
    try { history.replaceState(null, "", String(s) ? "?" + s : location.pathname); } catch {} };
  wf.addEventListener("input", run); wf.addEventListener("submit", e => e.preventDefault()); run();
}

// Sharing uses the address the reader is actually on
const wa = $("[data-wa]"), cp = $("[data-copy]");
if (wa) wa.href = "https://wa.me/?text=" + encodeURIComponent($("h1").textContent + " " + location.href.split("#")[0]);
cp?.addEventListener("click", async () => { try { await navigator.clipboard.writeText(location.href.split("#")[0]); cp.textContent = "Link copied"; } catch { cp.textContent = "Copy it from the address bar"; } });

// A photo that cannot load leaves no broken frame
$$(".pic img, figure img").forEach(i => { const drop = () => i.closest(".pic, figure").remove(); if (i.complete && i.currentSrc && !i.naturalWidth) drop(); else i.addEventListener("error", drop); });
}
