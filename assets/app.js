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
  // Links to a part of the same page: a slide still in motion can cancel the browser's own jump, so stop it first
  track.addEventListener("click", e => { const l = e.target.closest('a[href^="#"]'), to = l && document.getElementById(l.hash.slice(1)); if (!to) return; e.preventDefault();
    track.scrollTo({ left: all.indexOf(l.closest(".slide")) * track.clientWidth, behavior: "instant" }); history.pushState(null, "", l.hash);
    to.tabIndex = -1; to.style.outline = "none"; to.focus({ preventScroll: true }); requestAnimationFrame(() => to.scrollIntoView({ behavior: "instant" })); });
  play.addEventListener("click", () => { on = !on; last = Date.now(); label(); });
  box.addEventListener("pointerenter", e => { hold = e.pointerType === "mouse"; }); box.addEventListener("pointerleave", () => { hold = false; last = Date.now(); });
  setInterval(() => { if (!on || hold || document.hidden || (box.contains(document.activeElement) && document.activeElement !== play)) { last = Date.now(); return; } if (Date.now() - last > 7000) { last = Date.now(); go(at + 1); } }, 500);
  label();
}

// Gallery: filter, load more, and a viewer for photos and videos
const tiles = $(".tiles"), view = $("#viewer");
if (tiles) {
  const items = $$("li", tiles), pick = $("#gf"), more = $("#gm"), per = +tiles.dataset.page || items.length;
  let size = per, now;
  const show = () => { const fit = items.filter(l => !pick?.value || l.dataset.kind === pick.value); items.forEach(l => { l.hidden = true; }); fit.slice(0, size).forEach(l => { l.hidden = false; });
    if (more) { more.hidden = fit.length <= size; $("#gn").textContent = `Showing ${Math.min(size, fit.length)} of ${fit.length}`; } };
  const stage = $(".stage", view), open = l => { now = l; const a = $("a", l), d = a.dataset, small = $("small", view);
    const m = document.createElement(d.video ? "iframe" : "img");
    if (d.video) { m.title = $("b", a).lastChild.textContent; m.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; m.allowFullscreen = true; m.referrerPolicy = "strict-origin-when-cross-origin"; m.src = `https://www.youtube-nocookie.com/embed/${d.video}?autoplay=1&rel=0`; } else { m.alt = d.cap; m.src = d.big; }
    stage.replaceChildren(m); $("b", view).textContent = $("b", a).lastChild.textContent + "."; $(".cap p>span", view).textContent = d.cap;
    const link = (t, h) => { const x = document.createElement("a"); x.href = h; x.textContent = t; return x; };
    small.replaceChildren($("time", a).textContent + (d.video ? ". Video: " : ". Photo: "), link(d.credit, a.href), ...(d.lic ? [", ", link(d.lic, d.licurl)] : []), ...("read" in d ? [". ", link("Read the full story", a.href)] : []));
    if (!view.open) view.showModal(); };
  const step = n => { const seen = items.filter(l => !l.hidden); open(seen[(seen.indexOf(now) + n + seen.length) % seen.length]); };
  tiles.addEventListener("click", e => { const l = e.target.closest("li"); if (!l || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); open(l); });
  $$("[data-step]", view).forEach(b => b.addEventListener("click", () => step(+b.dataset.step)));
  $("[data-shut]", view).addEventListener("click", () => view.close());
  view.addEventListener("click", e => { if (e.target === view) view.close(); });
  view.addEventListener("keydown", e => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
  view.addEventListener("close", () => { stage.replaceChildren(); $("a", now).focus(); });
  pick?.addEventListener("change", () => { size = per; show(); });
  more?.addEventListener("click", () => { const next = items.filter(l => !pick.value || l.dataset.kind === pick.value)[size]; size += 8; show(); $("a", next).focus(); });
  $$("img", tiles).forEach(i => i.addEventListener("error", () => { const l = i.closest("li"); items.splice(items.indexOf(l), 1); l.remove(); show(); }));
  show();
}

// Fact checks: filter, load more, and a search that starts from a pasted link or a claim
const fl = $("#fl");
if (fl) {
  const items = $$("li", fl), pick = $("#fv"), more = $("#fm"), per = +fl.dataset.page, out = $("#fr"), el = (t, p = {}, ...kids) => { const x = Object.assign(document.createElement(t), p); x.append(...kids); return x; };
  let size = per;
  const fit = () => items.filter(l => !pick.value || l.dataset.side === pick.value);
  const show = () => { const f = fit(); items.forEach(l => { l.hidden = true; }); f.slice(0, size).forEach(l => { l.hidden = false; }); more.hidden = f.length <= size; $("#fn").textContent = `Showing ${Math.min(size, f.length)} of ${f.length}`; };
  pick.addEventListener("change", () => { size = per; show(); });
  more.addEventListener("click", () => { const next = fit()[size]; size += per; show(); $(".truth", next).focus(); });
  show();
  const dull = new Set("the and for that this with from has have had was were are his her its not you your who what when how why did does will been into over under after about than then they their news story video html www com https http ghana mahama president ndc npp says said claim claims false fake true check fact".split(" "));
  $("#fc").addEventListener("submit", e => { e.preventDefault();
    let text = $("#fq").value.trim(), link = false;
    if (/^(https?:\/\/|www\.)\S+$/i.test(text)) { link = true; try { text = decodeURIComponent(new URL(text.replace(/^www/i, "https://www")).pathname); } catch { text = ""; } text = text.split("/").sort((a, b) => (b.match(/[a-z]{3,}/gi) ?? []).length - (a.match(/[a-z]{3,}/gi) ?? []).length)[0].replace(/\.\w{2,5}$/, "").replace(/[-_+]+/g, " ").replace(/\b\w*\d{4,}\w*\b/g, "").trim(); }
    const words = [...new Set(norm(text).match(/[a-z0-9]{3,}/g) ?? [])], keys = words.filter(w => !dull.has(w));
    if (words.length < 2) { out.replaceChildren(el("p", { textContent: link ? "That link doesn't show what the story says. Type its headline instead." : "Add a few more words so we can search for it." })); return; }
    const hits = items.map(l => { const t = " " + norm($(".claim", l).textContent + " " + $("article>p", l).textContent).replace(/[^a-z0-9]+/g, " "); return [keys.filter(k => t.includes(" " + (k.length > 5 ? k.slice(0, -2) : k))).length, l]; }).filter(([n]) => n >= Math.max(1, Math.min(2, keys.length))).sort((a, b) => b[0] - a[0]).slice(0, 3);
    const q = encodeURIComponent(words.slice(0, 9).join(" ")), a = (t, h) => el("a", { href: h, textContent: t });
    out.replaceChildren(el("p", { textContent: hits.length ? "These checks may match. Read them before deciding:" : "We have no check on that yet. That doesn't mean it is true." }),
      ...(hits.length ? [el("ul", {}, ...hits.map(([, l]) => el("li", {}, el("b", { textContent: $(".stamp", l).lastChild.textContent }), a($("h3", l).textContent, $(".truth", l).href))))] : []),
      el("p", {}, "Search for it on ", a("Google Fact Check Explorer", `https://toolbox.google.com/factcheck/explorer/search/${q};hl=en`), ", ", a("GhanaFact", `https://ghanafact.com/?s=${q}`), " or ", a("Dubawa", `https://ghana.dubawa.org/?s=${q}`), "."));
  });
}

// Sharing uses the address the reader is actually on
const wa = $("[data-wa]"), cp = $("[data-copy]");
if (wa) wa.href = "https://wa.me/?text=" + encodeURIComponent($("h1").textContent + " " + location.href.split("#")[0]);
cp?.addEventListener("click", async () => { try { await navigator.clipboard.writeText(location.href.split("#")[0]); cp.textContent = "Link copied"; } catch { cp.textContent = "Copy it from the address bar"; } });

// A photo that cannot load leaves no broken frame
$$(".pic img, figure img").forEach(i => { const drop = () => i.closest(".pic, figure").remove(); if (i.complete && i.currentSrc && !i.naturalWidth) drop(); else i.addEventListener("error", drop); });

// Leader buttons: open a short card on this page
const whoBox = $("#who");
if (whoBox) {
  const all = $("#allmins"), list = $(".mins");
  all.hidden = false;
  all.addEventListener("click", () => { const next = $$("li", list).find(l => !l.offsetHeight); list.classList.add("all"); all.remove(); $("a", next).focus(); });
  $$("[data-who]").forEach(a => a.addEventListener("click", e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    $("div", whoBox).replaceChildren(a.nextElementSibling.content.cloneNode(true));
    $("h2", whoBox).id = "whon";
    whoBox.showModal(); whoBox.scrollTop = 0;
  }));
  whoBox.addEventListener("click", e => { if (e.target === whoBox || e.target.closest("[data-shut]")) whoBox.close(); });
}
}

// Links to a part of a page: the text can move while the page loads, so land again once it has settled
if (location.hash.length > 1) {
  const spot = document.getElementById(location.hash.slice(1));
  let moved = false;
  for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(e, () => { moved = true; }, { once: true, passive: true });
  const land = () => { if (spot && !moved) spot.scrollIntoView({ behavior: "instant" }); };
  addEventListener("load", () => { land(); document.fonts?.ready.then(land); setTimeout(land, 400); });
}
