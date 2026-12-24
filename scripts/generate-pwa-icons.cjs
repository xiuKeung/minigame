// Requires sharp: NODE_PATH=<directory containing sharp> node scripts/generate-pwa-icons.cjs
// Keep the same artwork and scale in ordinary and maskable icons.
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const assets = path.resolve(__dirname, '../assets');
const apps = [
  { name: 'hanzi', size: 120, background: '#fff8ed' },
  { name: 'times', size: 160, background: '#fff8e8' },
  { name: 'minigame', size: 160, background: '#f6f8ff' },
];

async function generate() {
  for (const { name, size, background } of apps) {
    const source = await fs.readFile(path.join(assets, `${name}-mark.svg`), 'utf8');
    const artwork = source.replace(/^[\s\S]*?<svg\b[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    // The Hanzi badge has squarer corners and needs more inset to fit
    // the maskable safe circle (centre 80,80 and radius 64).
    const fraction = name === 'hanzi' ? 0.62 : 0.74;
    const scale = fraction * 160 / size;
    const inset = (160 - size * scale) / 2;
    const foreground = `<g transform="translate(${inset} ${inset}) scale(${scale})">${artwork}</g>`;
    for (const maskable of [false, true]) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">\n${maskable ? `<rect width="160" height="160" fill="${background}"/>` : ''}\n${foreground}\n</svg>\n`;
      const suffix = maskable ? 'maskable' : 'install';
      await fs.writeFile(path.join(assets, `${name}-mark-${suffix}.svg`), svg);
      for (const pixels of maskable ? [192, 512] : [180, 192, 512]) {
        let raster = sharp(Buffer.from(svg), { density: 384 }).resize(pixels, pixels);
        // iOS touch icons require an opaque background; ordinary Android
        // icons retain transparency instead of baking in a white square.
        if (pixels === 180) raster = raster.flatten({ background });
        await raster.png().toFile(path.join(assets, `${name}-mark-${maskable ? 'maskable-' : ''}${pixels}.png`));
      }
    }
  }
}

generate().catch(error => { console.error(error); process.exitCode = 1; });
