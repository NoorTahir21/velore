/**
 * VELORÉ — re-render the section images from the hero 3D car.
 * Run on the homepage (served over http) in the browser console, after the 3D car has loaded:
 *   1. paste this whole file, press Enter
 *   2. await __save("gt-featured", 2400, 1200)   // downloads velore-gt-featured.jpg
 * Sizes used on the site: gt-featured / gt-rear 2400x1200, gt-profile 2400x1350, gt-wheel 1600x1600,
 * gt-card / one-card / velore-x / velore-s / velore-energy / velore-aero / velore-side 1600x1200.
 * Save into assets/images/ (gt-* and one-card get a "velore-" prefix; the velore-* names are used as-is).
 * cfg: [paint, wheels, interior] ids from OPTIONS in js/configurator.js; null keeps the hero's red GT.
 */
// Shared by the preview and final render steps. Each shot: view, paint/wheels/interior ids, background.
window.__SHOTS = {
  "gt-featured":   { view: { pos: [9.1, 2.0, 10.75], look: [0, 0.6, 0.45], door: 0, fov: 18 }, cfg: null, bg: "light" },
  "gt-profile":    { view: { pos: [11.5, 0.95, 0.24], look: [0, 0.6, 0.24], door: 0, fov: 16 }, cfg: null, bg: "light" },
  "gt-wheel":      { view: { pos: [3.4, 0.55, 3.1], look: [0.9, 0.42, 1.45], door: 0, fov: 26 }, cfg: null, bg: "light" },
  "gt-rear":       { view: { pos: [-8.6, 1.5, -9.6], look: [0, 0.6, 0.1], door: 0, fov: 13 }, cfg: null, bg: "light" },
  "gt-card":       { view: { pos: [9.1, 1.6, 10.75], look: [0, 0.6, 0.45], door: 0, fov: 13.5 }, cfg: null, bg: "dark" },
  "one-card":      { view: { pos: [-9.1, 2.1, 10.75], look: [0, 0.6, 0.45], door: 0, fov: 13.5 }, cfg: ["midnight", "sport", "obsidian"], bg: "dark" },
  "velore-x":      { view: { pos: [-7.6, 1.7, -10.6], look: [0, 0.55, 0.1], door: 0, fov: 15 }, cfg: ["obsidian", "performance", "obsidian"], bg: "dark" },
  "velore-s":      { view: { pos: [9.1, 2.1, 10.75], look: [0, 0.85, 0.5], door: 1, fov: 14.5 }, cfg: ["titanium", "aero", "ivory"], bg: "dark" },
  "velore-energy": { view: { pos: [4.2, 0.4, 0.3], look: [0.95, 0.32, 0.3], door: 0, fov: 34 }, cfg: ["titanium", "aero", "obsidian"], bg: "light" },
  "velore-aero":   { view: { pos: [-2.6, 0.62, -4.4], look: [0, 0.7, -1.2], door: 0, fov: 36 }, cfg: ["glacier", "aero", "ivory"], bg: "light" },
  "velore-side":   { view: { pos: [9.5, 0.85, 0.24], look: [0, 0.62, 0.24], door: 0, fov: 23 }, cfg: ["glacier", "aero", "ivory"], bg: "light" },
};
window.__render = async (name, w, h) => {
  const s = window.__SHOTS[name], O = VELORE.Configurator.OPTIONS;
  const f = (g, id) => O[g].find((o) => o.id === id).mats;
  const url = await VELORE.car3d.renderStill(s.view, s.cfg ? Object.assign({}, f("paint", s.cfg[0]), f("wheels", s.cfg[1]), f("interior", s.cfg[2])) : {});
  const img = new Image(); img.src = url; await img.decode();
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 0, h);
  if (s.bg === "dark") { grd.addColorStop(0, "#1b1b1f"); grd.addColorStop(0.62, "#0d0d10"); grd.addColorStop(1, "#060607"); }
  else { grd.addColorStop(0, "#cbc6bf"); grd.addColorStop(0.46, "#e3dfd9"); grd.addColorStop(0.7, "#ddd8d1"); grd.addColorStop(1, "#c4bdb3"); }
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  const k = Math.max(w / img.width, h / img.height), dw = img.width * k, dh = img.height * k;
  g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  return c;
};
window.__save = async (name, w, h) => {
  const c = await window.__render(name, w, h);
  const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.88));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = (name.startsWith("velore-") ? name : `velore-${name}`) + ".jpg";
  a.click();
};
