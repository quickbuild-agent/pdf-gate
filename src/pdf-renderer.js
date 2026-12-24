import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';

export const VALID_TEMPLATES = ['invoice', 'receipt', 'quote', 'certificate'];
const TEMPLATES = VALID_TEMPLATES;
const MAX_ITEMS = 50;
const MAX_STR = 512;
const MAX_TITLE = 128;
const MAX_QTY = 999_999;
const MAX_PRICE = 1e12;

function str(v, max = MAX_STR) {
  if (v == null) return '';
  const s = String(v).trim();
  if (s.length > max) return s.slice(0, max);
  return s;
}

function partyName(p) {
  if (p == null) return '';
  if (typeof p === 'string') return str(p, MAX_TITLE);
  return str(p.name || p.title || '', MAX_TITLE);
}

function partyExtra(p) {
  if (!p || typeof p !== 'string') return str(p?.address || p?.email || '', MAX_STR);
  return '';
}

function validateCertificate(body) {
  const recipient = str(body.recipient, MAX_TITLE);
  const title = str(body.title, MAX_TITLE);
  const issuerName = partyName(body.issuer);
  const date = str(body.date, 64);
  const certificateId = str(body.certificateId, MAX_TITLE);
  if (!recipient) return { ok: false, error: 'recipient is required' };
  if (!title) return { ok: false, error: 'title is required' };
  if (!issuerName) return { ok: false, error: 'issuer is required' };
  if (!date) return { ok: false, error: 'date is required' };
  if (!certificateId) return { ok: false, error: 'certificateId is required' };
  return {
    ok: true,
    payload: {
      template: 'certificate',
      recipient: { name: recipient },
      title,
      issuer: { name: issuerName },
      date,
      certificateId,
      note: str(body.note, MAX_STR),
    },
  };
}

export function validateRenderPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'body must be a JSON object' };
  }
  const template = str(body.template, 32).toLowerCase();
  if (!TEMPLATES.includes(template)) {
    return { ok: false, error: `template must be one of: ${TEMPLATES.join(', ')}` };
  }
  if (template === 'certificate') return validateCertificate(body);

  const title = str(body.title || body.number || body.invoiceNumber || body.receiptNumber || body.quoteNumber, MAX_TITLE);
  if (!title) return { ok: false, error: 'title or number is required' };
  const issuerName = partyName(body.issuer);
  if (!issuerName) return { ok: false, error: 'issuer is required' };
  const recipientName = partyName(body.recipient || body.client);
  if (!recipientName) return { ok: false, error: 'recipient or client is required' };
  if (!Array.isArray(body.items)) return { ok: false, error: 'items must be an array' };
  if (body.items.length === 0) return { ok: false, error: 'items must not be empty' };
  if (body.items.length > MAX_ITEMS) return { ok: false, error: `items max ${MAX_ITEMS}` };

  const items = [];
  for (let i = 0; i < body.items.length; i++) {
    const it = body.items[i];
    if (!it || typeof it !== 'object') return { ok: false, error: `items[${i}] must be an object` };
    const description = str(it.description, MAX_STR);
    if (!description) return { ok: false, error: `items[${i}].description is required` };
    const qty = Number(it.qty);
    if (!Number.isFinite(qty) || qty <= 0 || qty > MAX_QTY) {
      return { ok: false, error: `items[${i}].qty must be a positive number <= ${MAX_QTY}` };
    }
    const unitPrice = Number(it.unitPrice ?? it.price);
    if (!Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > MAX_PRICE) {
      return { ok: false, error: `items[${i}].unitPrice must be a valid non-negative number` };
    }
    items.push({ description, qty, unitPrice });
  }

  return {
    ok: true,
    payload: {
      template,
      title,
      date: str(body.date, 64) || new Date().toISOString().slice(0, 10),
      issuer: { name: issuerName, extra: partyExtra(body.issuer) },
      recipient: { name: recipientName, extra: partyExtra(body.recipient || body.client) },
      items,
      subtotal: body.subtotal != null ? Number(body.subtotal) : undefined,
      tax: body.tax != null ? Number(body.tax) : undefined,
      total: body.total != null ? Number(body.total) : undefined,
      notes: str(body.notes, MAX_STR),
    },
  };
}

function money(n) {
  return Number(n).toFixed(2);
}

export function shouldShowTaxLine(template, taxAmount) {
  if (template === 'receipt') return taxAmount > 0;
  return true;
}

export function computeTotals(items, subtotal, tax, total) {
  const sub = items.reduce((s, it) => s + Number(it.qty) * Number(it.unitPrice), 0);
  const s = subtotal != null && Number.isFinite(Number(subtotal)) ? Number(subtotal) : sub;
  const t = tax != null && Number.isFinite(Number(tax)) ? Number(tax) : 0;
  const tot = total != null && Number.isFinite(Number(total)) ? Number(total) : s + t;
  return { subtotal: s, tax: t, total: tot };
}

function headerLabel(template) {
  if (template === 'receipt') return 'RECEIPT';
  if (template === 'quote') return 'QUOTE';
  return 'INVOICE';
}

function drawWatermark(page, font) {
  const { width, height } = page.getSize();
  page.drawText('PREVIEW — PDF GATE', {
    x: width * 0.08,
    y: height * 0.45,
    size: 36,
    font,
    color: rgb(0.75, 0.75, 0.75),
    rotate: degrees(-35),
    opacity: 0.35,
  });
}

async function renderCertificate(data, { watermark = false } = {}) {
  const pdf = await PDFDocument.create();
  const serif = await pdf.embedFont(StandardFonts.TimesRoman);
  const serifBold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const sans = await pdf.embedFont(StandardFonts.Helvetica);
  const page = pdf.addPage([792, 612]);
  const { width, height } = page.getSize();
  const margin = 36;
  const inner = 24;

  page.drawRectangle({
    x: margin,
    y: margin,
    width: width - margin * 2,
    height: height - margin * 2,
    borderWidth: 3,
    borderColor: rgb(0.15, 0.28, 0.52),
    color: rgb(0.99, 0.98, 0.96),
  });
  page.drawRectangle({
    x: margin + inner,
    y: margin + inner,
    width: width - (margin + inner) * 2,
    height: height - (margin + inner) * 2,
    borderWidth: 1,
    borderColor: rgb(0.55, 0.62, 0.75),
  });

  if (watermark) drawWatermark(page, sans);

  let y = height - margin - inner - 50;
  const cx = width / 2;
  const centerText = (text, size, font, color = rgb(0.12, 0.12, 0.18)) => {
    const w = font.widthOfTextAtSize(text, size);
    page.drawText(text, { x: cx - w / 2, y, size, font, color });
    y -= size + 14;
  };

  centerText('CERTIFICATE', 14, sans, rgb(0.2, 0.35, 0.55));
  y -= 8;
  centerText(data.title, 28, serifBold);
  y -= 10;
  centerText('This is to certify that', 13, serif, rgb(0.35, 0.35, 0.4));
  centerText(data.recipient.name, 26, serifBold, rgb(0.08, 0.15, 0.35));
  y -= 6;
  if (data.note) {
    const note = data.note.length > 120 ? data.note.slice(0, 117) + '...' : data.note;
    centerText(note, 12, serif, rgb(0.3, 0.3, 0.35));
  }
  y -= 28;
  centerText(`Issued by ${data.issuer.name}`, 12, sans);
  centerText(`Date: ${data.date}`, 11, sans, rgb(0.4, 0.4, 0.45));
  centerText(`Certificate ID: ${data.certificateId}`, 10, sans, rgb(0.45, 0.45, 0.5));

  const bytes = await pdf.save();
  if (bytes.length < 5 || String.fromCharCode(...bytes.slice(0, 5)) !== '%PDF-') {
    throw new Error('invalid pdf bytes');
  }
  return bytes;
}

export async function renderPdf(validatedPayload, { watermark = false } = {}) {
  const data = validatedPayload;
  if (data.template === 'certificate') return renderCertificate(data, { watermark });

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const page = pdf.addPage([612, 792]);
  const { height } = page.getSize();
  let y = height - 50;

  if (watermark) drawWatermark(page, font);

  const label = headerLabel(data.template);
  page.drawText(label, { x: 50, y, size: 22, font: bold, color: rgb(0.05, 0.2, 0.45) });
  y -= 36;

  const line = (text, size, f = font, color = rgb(0.12, 0.12, 0.12)) => {
    page.drawText(String(text), { x: 50, y, size, font: f, color });
    y -= size + 6;
  };

  line(`${label[0]}${label.slice(1).toLowerCase()} #: ${data.title}`, 11, bold);
  line(`Date: ${data.date}`, 10);
  y -= 6;
  line(`From: ${data.issuer.name}`, 10, bold);
  if (data.issuer.extra) line(data.issuer.extra, 9);
  line(`To: ${data.recipient.name}`, 10, bold);
  if (data.recipient.extra) line(data.recipient.extra, 9);
  y -= 8;

  page.drawText('Description', { x: 50, y, size: 10, font: bold });
  page.drawText('Qty', { x: 320, y, size: 10, font: bold });
  page.drawText('Unit', { x: 380, y, size: 10, font: bold });
  page.drawText('Line', { x: 460, y, size: 10, font: bold });
  y -= 4;
  page.drawLine({ start: { x: 50, y }, end: { x: 562, y }, thickness: 1, color: rgb(0.7, 0.7, 0.7) });
  y -= 16;

  for (const it of data.items) {
    const lineTotal = it.qty * it.unitPrice;
    page.drawText(it.description.slice(0, 52), { x: 50, y, size: 9, font });
    page.drawText(String(it.qty), { x: 320, y, size: 9, font });
    page.drawText(money(it.unitPrice), { x: 380, y, size: 9, font });
    page.drawText(money(lineTotal), { x: 460, y, size: 9, font });
    y -= 14;
    if (y < 120) break;
  }

  const totals = computeTotals(data.items, data.subtotal, data.tax, data.total);
  y -= 8;
  line(`Subtotal: $${money(totals.subtotal)}`, 10, font, rgb(0.2, 0.2, 0.2));
  if (shouldShowTaxLine(data.template, totals.tax)) line(`Tax: $${money(totals.tax)}`, 10);
  line(`Total: $${money(totals.total)}`, 12, bold);
  if (data.notes) {
    y -= 8;
    line(`Notes: ${data.notes}`, 9);
  }

  const bytes = await pdf.save();
  if (bytes.length < 5 || String.fromCharCode(...bytes.slice(0, 5)) !== '%PDF-') {
    throw new Error('invalid pdf bytes');
  }
  return bytes;
}

/** UTF-8 decode of PDF literal strings for tests */
export function pdfBytesContainText(bytes, text) {
  const s = new TextDecoder('latin1').decode(bytes);
  return s.includes(text);
}