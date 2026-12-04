import { MEETING_POINT_TYPES, RELATIONS } from '../../data/plan';
import type { Plan } from '../../types/plan';
import { downloadFile } from '../../utils/download';
import { sortedContacts } from './ContactsEditor';

/**
 * Cardul de portofel ca imagine PNG (mărimea unui card bancar, 85,6 × 54 mm, la ~300 dpi).
 * Se desenează direct pe canvas, cu fonturile site-ului, ca să arate la fel pe orice dispozitiv.
 */
const W = 1012;
const H = 638;
const NAVY = '#0b223d';
const ORANGE = '#f97316';

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}

export async function drawWalletCard(plan: Plan): Promise<HTMLCanvasElement> {
  await Promise.all(['400 30px Inter', '700 30px Inter', '800 30px "Plus Jakarta Sans"'].map((font) => document.fonts.load(font).catch(() => [])));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // fundal cu colțuri rotunjite
  ctx.fillStyle = NAVY;
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 44);
  ctx.fill();
  ctx.clip(); // decorul nu iese din colțurile rotunjite
  ctx.fillStyle = 'rgba(249,115,22,0.12)';
  ctx.beginPath();
  ctx.arc(W - 60, 40, 180, 0, Math.PI * 2);
  ctx.fill();

  // antet: „Eu Știu!” + 112
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.roundRect(48, 44, 64, 64, 16);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '800 30px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText('✋', 61, 88);
  ctx.fillText('Eu Știu!', 128, 74);
  ctx.font = '400 22px Inter, sans-serif';
  ctx.fillStyle = '#aec4e0';
  ctx.fillText('Planul meu de urgență', 128, 104);
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.roundRect(W - 220, 40, 172, 96, 20);
  ctx.fill();
  ctx.fillStyle = NAVY;
  ctx.textAlign = 'center';
  ctx.font = '700 17px Inter, sans-serif';
  ctx.fillText('URGENȚE', W - 134, 70);
  ctx.font = '800 44px Inter, sans-serif';
  ctx.fillText('112', W - 134, 118);
  ctx.textAlign = 'left';

  // contacte
  ctx.fillStyle = '#7c9fc9';
  ctx.font = '700 20px Inter, sans-serif';
  ctx.fillText('CONTACTE', 48, 190);
  const contacts = sortedContacts(plan.contacts).slice(0, 4);
  ctx.font = '400 26px Inter, sans-serif';
  if (contacts.length === 0) {
    ctx.fillStyle = '#aec4e0';
    ctx.fillText('Adaugă contacte în „Planul meu”', 48, 236);
  }
  contacts.forEach((contact, index) => {
    const y = 240 + index * 58;
    const name = `${contact.isPrimary ? '★ ' : ''}${contact.name || RELATIONS.find((r) => r.id === contact.relation)?.label || 'Contact'}`;
    ctx.fillStyle = '#fff';
    ctx.font = '400 30px Inter, sans-serif';
    ctx.fillText(fitText(ctx, name, 250), 48, y);
    ctx.font = '700 30px Inter, sans-serif';
    ctx.fillText(contact.phone, 310, y);
  });

  // puncte de întâlnire
  ctx.fillStyle = '#7c9fc9';
  ctx.font = '700 20px Inter, sans-serif';
  ctx.fillText('NE ÎNTÂLNIM LA', 560, 190);
  MEETING_POINT_TYPES.forEach((type, index) => {
    const point = plan.meetingPoints.find((p) => p.type === type.id);
    const y = 236 + index * 112;
    ctx.fillStyle = '#aec4e0';
    ctx.font = '400 20px Inter, sans-serif';
    ctx.fillText(type.title, 560, y);
    ctx.fillStyle = '#fff';
    ctx.font = '700 30px Inter, sans-serif';
    ctx.fillText(fitText(ctx, point?.label ?? '—', 400), 560, y + 36);
    if (point?.locality) {
      ctx.font = '400 20px Inter, sans-serif';
      ctx.fillStyle = '#d6e2f0';
      ctx.fillText(fitText(ctx, [point.address, point.locality].filter(Boolean).join(', '), 400), 560, y + 66);
    }
  });

  // subsol
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, H - 76, W, 76);
  ctx.fillStyle = '#aec4e0';
  ctx.font = '400 19px Inter, sans-serif';
  ctx.fillText('Păstrează cardul în portofel. Actualizat: ' + new Date(plan.updatedAt).toLocaleDateString('ro-RO'), 48, H - 32);
  return canvas;
}

export async function downloadWalletCard(plan: Plan): Promise<void> {
  const canvas = await drawWalletCard(plan);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (blob) downloadFile('card-de-urgenta-eu-stiu.png', blob);
}
