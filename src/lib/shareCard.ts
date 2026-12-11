import type { CaseFile } from '../types/atlas';
import { CHAPTER_BY_ID, EVIDENCE_META, OUTCOME_META } from '../data/meta';
import { fmtDate } from './format';
import { shareUrl } from './router';

const W = 1080;
const H = 1350;
const PAD = 72;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function fitHeadline(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  for (let size = 84; size >= 44; size -= 4) {
    ctx.font = `700 ${size}px "Newsreader Variable", Newsreader, Georgia, serif`;
    const lines = wrap(ctx, text, maxWidth);
    if (lines.length <= maxLines) return { size, lines };
  }
  ctx.font = `700 44px "Newsreader Variable", Newsreader, Georgia, serif`;
  return { size: 44, lines: wrap(ctx, text, maxWidth).slice(0, maxLines) };
}

/** Draws a 1080x1350 share card (WhatsApp status / Instagram) and downloads it as PNG. */
export async function downloadShareCard(c: CaseFile): Promise<void> {
  try {
    // Load the faces the card draws with, even if this page has not used them yet.
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    await Promise.all(['700 44px "Newsreader Variable"', '400 34px "Source Serif 4 Variable"', '400 40px Anton', '600 24px "IBM Plex Mono"', '700 24px Archivo'].map((f) => fonts?.load(f)));
    await fonts?.ready;
  } catch {
    /* ignore */
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // paper
  ctx.fillStyle = '#f3eee3';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#14110f';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  // top band
  ctx.fillStyle = '#14110f';
  ctx.fillRect(0, 0, W, 130);
  ctx.fillStyle = '#d7261e';
  ctx.fillRect(0, 124, W, 8);
  ctx.fillStyle = '#d7261e';
  ctx.fillRect(PAD, 34, 262, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = '48px Anton, Impact, sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('CJP ARCHIVE', PAD + 14, 86);
  ctx.fillStyle = '#e9e2d3';
  ctx.font = '700 24px Archivo, Arial, sans-serif';
  const chap = (CHAPTER_BY_ID[c.chapter]?.title || '').toUpperCase();
  ctx.textAlign = 'right';
  ctx.fillText(chap, W - PAD, 76);
  ctx.textAlign = 'left';

  let y = 200;
  // evidence line
  ctx.fillStyle = c.evidence === 'allegation' ? '#5e574d' : c.evidence === 'court' ? '#1e5b45' : '#1f3a5f';
  ctx.font = '800 26px Archivo, Arial, sans-serif';
  const evText = `■ ${EVIDENCE_META[c.evidence].label.toUpperCase()}   ·   ${fmtDate(c.dateStart).toUpperCase()}`;
  ctx.fillText(evText, PAD, y);
  y += 40;

  // headline
  ctx.fillStyle = '#14110f';
  const { size, lines } = fitHeadline(ctx, c.headline, W - PAD * 2, 5);
  ctx.font = `700 ${size}px "Newsreader Variable", Newsreader, Georgia, serif`;
  for (const l of lines) {
    y += size * 1.08;
    ctx.fillText(l, PAD, y);
  }
  y += 30;

  // money
  if (c.money) {
    ctx.fillStyle = '#d7261e';
    ctx.font = '120px Anton, Impact, sans-serif';
    const amt = `₹${Math.round(c.money.crore).toLocaleString('en-IN')} CR`;
    y += 112;
    ctx.fillText(amt, PAD, y);
    y += 20;
  }

  // dek
  ctx.fillStyle = '#2b2621';
  ctx.font = '400 34px "Source Serif 4 Variable", "Source Serif 4", Georgia, serif';
  const dekLines = wrap(ctx, c.dek, W - PAD * 2).slice(0, Math.max(2, Math.floor((H - 330 - y) / 48)));
  for (const l of dekLines) {
    y += 48;
    ctx.fillText(l, PAD, y);
  }

  // stamp
  const stamp = OUTCOME_META[c.outcome];
  ctx.save();
  ctx.translate(W - PAD - 190, H - 270);
  ctx.rotate(-0.07);
  ctx.strokeStyle = stamp.tone === 'green' ? '#1e5b45' : stamp.tone === 'ink' ? '#14110f' : '#d7261e';
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = 6;
  ctx.font = '800 40px Archivo, Arial, sans-serif';
  const sw = ctx.measureText(stamp.stamp.toUpperCase()).width + 48;
  ctx.strokeRect(-sw / 2, -42, sw, 80);
  ctx.lineWidth = 2;
  ctx.strokeRect(-sw / 2 + 8, -34, sw - 16, 64);
  ctx.textAlign = 'center';
  ctx.fillText(stamp.stamp.toUpperCase(), 0, 13);
  ctx.restore();

  // footer
  ctx.fillStyle = '#14110f';
  ctx.fillRect(0, H - 150, W, 150);
  ctx.fillStyle = '#f2c230';
  ctx.font = '600 24px "IBM Plex Mono", monospace';
  const primary = c.sources.find((s) => ['court', 'cag', 'parliament', 'govt'].includes(s.type)) || c.sources[0];
  const srcLine = `Source: ${primary?.outlet || ''}${primary?.date ? `, ${fmtDate(primary.date)}` : ''} + ${Math.max(0, c.sources.length - 1)} more`;
  ctx.fillText(srcLine.slice(0, 70), PAD, H - 92);
  ctx.fillStyle = '#e9e2d3';
  ctx.font = '500 22px "IBM Plex Mono", monospace';
  ctx.fillText(shareUrl(c.id).replace(/^https?:\/\//, '').slice(0, 76), PAD, H - 52);

  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  if (!blob) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `cjp-archive-${c.id}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
