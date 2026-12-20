// Renders the launcher icon and splash screens with headless Chromium.
// Usage (from app/): node scripts/gen-android-assets.cjs
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const RES = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');

const tile = (size) => `
  <div style="position:absolute;left:50%;top:50%;width:${size * 0.46}px;height:${size * 0.6}px;transform:translate(-50%,-52%) rotate(-8deg);
    background:linear-gradient(160deg,#fffdf4,#efe2c2);border-radius:${size * 0.07}px;box-shadow:0 ${size * 0.045}px 0 #2f7a4f,0 ${size * 0.06}px ${size * 0.08}px rgba(0,0,0,.45);
    display:flex;align-items:center;justify-content:center;font-family:'WenQuanYi Zen Hei','Noto Sans CJK SC',sans-serif;font-weight:900;font-size:${size * 0.4}px;color:#c0262d;">西</div>`;

const iconHtml = (size, bg, round) => `<html><body style="margin:0;width:${size}px;height:${size}px;overflow:hidden;background:transparent">
  <div style="position:relative;width:${size}px;height:${size}px;${bg ? `background:radial-gradient(circle at 35% 30%,#b8321f,#7a1712 60%,#3d0906);` : ''}border-radius:${round ? '50%' : bg ? size * 0.18 + 'px' : 0};overflow:hidden;${bg ? `box-shadow:inset 0 0 0 ${size * 0.035}px #e9b949;` : ''}">
    ${tile(bg ? size : size * 0.62)}
  </div></body></html>`;

const splashHtml = (w, h) => {
  const s = Math.min(w, h);
  return `<html><body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:radial-gradient(ellipse at 50% 40%,#8a2a17,#4a120a 55%,#1a0604);
    display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:'WenQuanYi Zen Hei','Noto Sans CJK SC',sans-serif">
    <div style="font-size:${s * 0.16}px;font-weight:900;color:#e9b949;letter-spacing:.06em;text-shadow:0 ${s * 0.008}px 0 #3d0906">西遊麻將</div>
    <div style="font-size:${s * 0.055}px;font-weight:800;color:#fbf3e1;margin-top:${s * 0.02}px;font-family:sans-serif">Pilgrim's Mahjong</div>
  </body></html>`;
};

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const shot = async (html, w, h, file) => {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(html);
    await p.screenshot({ path: file, omitBackground: true });
  };
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, m] of Object.entries(dens)) {
    const dir = path.join(RES, `mipmap-${d}`);
    await shot(iconHtml(48 * m, true, false), 48 * m, 48 * m, path.join(dir, 'ic_launcher.png'));
    await shot(iconHtml(48 * m, true, true), 48 * m, 48 * m, path.join(dir, 'ic_launcher_round.png'));
    await shot(iconHtml(108 * m, false, false), 108 * m, 108 * m, path.join(dir, 'ic_launcher_foreground.png'));
  }
  for (const dir of fs.readdirSync(RES).filter((x) => x.startsWith('drawable'))) {
    const f = path.join(RES, dir, 'splash.png');
    if (!fs.existsSync(f)) continue;
    const buf = fs.readFileSync(f);
    const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
    await shot(splashHtml(w, h), w, h, f);
  }
  fs.writeFileSync(path.join(RES, 'values', 'ic_launcher_background.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#7A1712</color>\n</resources>\n');
  await b.close();
  console.log('assets written');
})();
