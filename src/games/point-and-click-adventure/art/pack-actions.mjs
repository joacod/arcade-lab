import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { exporter } from './export.mjs';

const { selected, emit } = exporter(new URL('./', import.meta.url), ['arcade', 'deluxe']);

// The three complete silhouettes interlock across column edges. Follow the
// empty gaps on each master before downsampling to separate transparent cells.
for (const theme of ['', 'deluxe/']) {
  if (!selected(theme ? 'deluxe' : 'arcade')) continue;
  const path = file => fileURLToPath(new URL(theme + file, import.meta.url));
  const master = await sharp(path('source/actions.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = master.info;
  if (width !== 1254 || height !== 1254 || channels !== 4) throw new Error('Re-register the action master.');
  const sheets = [];
  for (let i = 0; i < 3; ++i) {
    const data = Buffer.from(master.data);
    const left = [0, 320, 754][i];
    for (let y = 0; y < height; y++) {
      const first = y < 600 ? 400 : 330;
      const second = y < 500 ? 875 : 750;
      const start = [0, first, second][i], end = [first, second, width][i];
      data.fill(0, y * width * 4, (y * width + start) * 4);
      data.fill(0, (y * width + end) * 4, (y + 1) * width * 4);
    }
    const input = await sharp(data, { raw: { width, height, channels } })
      .extract({ left, top: 0, width: [420, 560, 500][i], height })
      .resize({ height: 627 }).png().toBuffer();
    const { channels: stats } = await sharp(input).stats();
    if (!stats[3] || stats[3].max <= 32) throw new Error(`Empty pose ${i + 1} in ${theme}source/actions.png`);
    sheets.push({ input, left: [0, 210, 490][i], top: 0 });
  }
  const sheet = await sharp({ create: { width: 740, height: 627, channels: 4, background: '#00000000' } })
    .composite(sheets).webp({ quality: 92 }).toBuffer();
  await emit(theme + 'actions.webp', sheet);
}
