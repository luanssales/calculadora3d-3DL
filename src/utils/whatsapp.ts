import type { CompanyData, ItemPricingResult, QuoteA4Draft, QuoteItemInput } from '../types';
import { formatBRL, formatDateOnly } from './format';

export interface ClientQuotePayload {
  title?: string;
  clientName?: string;
  notes?: string;
  items: {
    input: QuoteItemInput;
    result: ItemPricingResult;
  }[];
  company: CompanyData;
}

export interface QuoteA4Totals {
  subtotal: number;
  discountAmount: number;
  finalTotal: number;
  totalPieces: number;
}

export function calculateQuoteA4Totals(draft: QuoteA4Draft): QuoteA4Totals {
  let subtotal = 0;
  let totalPieces = 0;

  for (const item of draft.items) {
    const qty = Math.max(0, Number.isFinite(item.quantity) ? item.quantity : 0);
    const price = Math.max(0, Number.isFinite(item.unitPrice) ? item.unitPrice : 0);
    subtotal += qty * price;
    totalPieces += qty;
  }

  const rawDiscount = Math.max(0, Number.isFinite(draft.discountValue) ? draft.discountValue : 0);
  const discountAmount =
    draft.discountType === 'percent'
      ? Math.min(subtotal, subtotal * (Math.min(rawDiscount, 100) / 100))
      : Math.min(subtotal, rawDiscount);

  const finalTotal = Math.max(0, subtotal - discountAmount);

  return { subtotal, discountAmount, finalTotal, totalPieces };
}

export function formatIsoDateBR(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return formatDateOnly();
  }
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

/**
 * Gera mensagem limpa e profissional para WhatsApp a partir do Orçamento A4.
 * NUNCA expõe custos internos, depreciação, energia, taxas ou margem de lucro.
 */
export function buildQuoteA4WhatsAppMessage(draft: QuoteA4Draft, company: CompanyData): string {
  const { subtotal, discountAmount, finalTotal } = calculateQuoteA4Totals(draft);
  const lines: string[] = [];

  lines.push(`*${company.name || 'Orçamento de Impressão 3D'}*`);
  lines.push(
    `_Orçamento ${draft.quoteNumber.trim() || ''} • ${formatIsoDateBR(draft.issueDate)}_`.trim()
  );
  lines.push('');

  if (draft.clientName.trim()) {
    lines.push(`Olá, *${draft.clientName.trim()}*! Segue seu orçamento:`);
  } else {
    lines.push('Olá! Segue o orçamento solicitado:');
  }
  lines.push('');

  draft.items.forEach((item, index) => {
    const name = item.description.trim() || `Item ${index + 1}`;
    const spec = [item.material.trim(), (item.color ?? '').trim()].filter(Boolean).join(' • ');
    const mat = spec ? ` (${spec})` : '';
    const lineTotal = item.quantity * item.unitPrice;
    lines.push(
      `${index + 1}. *${name}*${mat} — ${item.quantity}x ${formatBRL(item.unitPrice)} = *${formatBRL(lineTotal)}*`
    );
  });

  lines.push('');
  if (discountAmount > 0) {
    lines.push(`Subtotal: ${formatBRL(subtotal)}`);
    const discLabel =
      draft.discountType === 'percent'
        ? `Desconto (${draft.discountValue}%): -${formatBRL(discountAmount)}`
        : `Desconto: -${formatBRL(discountAmount)}`;
    lines.push(discLabel);
  }
  lines.push(`*TOTAL FINAL:* *${formatBRL(finalTotal)}*`);

  if (draft.deliveryTime.trim()) {
    lines.push('');
    lines.push(`*Prazo estimado:* ${draft.deliveryTime.trim()}`);
  }
  if (company.defaultPaymentTerms.trim()) {
    lines.push(`*Pagamento:* ${company.defaultPaymentTerms.trim()}`);
  }
  if (company.pixKey.trim()) {
    lines.push(`*Chave Pix:* ${company.pixKey.trim()}`);
  }
  if (draft.validity.trim()) {
    lines.push(`_Validade da proposta: ${draft.validity.trim()}_`);
  }

  const combinedNotes = [company.defaultNotes.trim(), draft.extraNotes.trim()]
    .filter(Boolean)
    .join(' ');
  if (combinedNotes) {
    lines.push('');
    lines.push(`*Obs.:* ${combinedNotes}`);
  }

  lines.push('');
  lines.push('────────────────────');
  lines.push(`*${company.name}*`);
  if (company.owner.trim()) lines.push(`Responsável: ${company.owner.trim()}`);
  if (company.whatsapp.trim()) lines.push(`WhatsApp: ${company.whatsapp.trim()}`);
  if (company.instagram.trim()) lines.push(`Instagram/Site: ${company.instagram.trim()}`);
  if (company.cityState.trim()) lines.push(company.cityState.trim());

  return lines.join('\n');
}

/**
 * Gera mensagem limpa e profissional para WhatsApp do cliente (Orçamento Rápido / Lote).
 * NUNCA expõe custos internos, depreciação, energia, taxas ou margem de lucro.
 */
export function buildWhatsAppMessage(payload: ClientQuotePayload): string {
  const { title, clientName, notes, items, company } = payload;

  const lines: string[] = [];
  lines.push(`*${company.name}*`);
  lines.push(`_Orçamento de Impressão 3D — ${formatDateOnly()}_`);
  lines.push('');

  if (clientName && clientName.trim()) {
    lines.push(`Olá, *${clientName.trim()}*! Segue seu orçamento:`);
    lines.push('');
  } else {
    lines.push('Olá! Segue o orçamento solicitado:');
    lines.push('');
  }

  if (title && title.trim() && items.length > 1) {
    lines.push(`*Projeto:* ${title.trim()}`);
    lines.push('');
  }

  let grandTotal = 0;

  items.forEach(({ input, result }, index) => {
    const pieceName = input.description.trim() || `Peça ${index + 1}`;
    const material = result.effectiveFilament?.name ?? 'FDM';
    const color = (input.color ?? '').trim();
    const spec = [material, color].filter(Boolean).join(' • ');
    const qty = result.piecesPerPlate;
    const unitPrice = result.finalPrice;
    const subtotal = result.plateFinalPrice;
    grandTotal += subtotal;

    if (items.length === 1) {
      lines.push(`*Peça:* ${pieceName}`);
      lines.push(`*Material:* ${material}`);
      if (color) {
        lines.push(`*Cor:* ${color}`);
      }
      lines.push(`*Quantidade:* ${qty} ${qty === 1 ? 'unidade' : 'unidades'}`);
      if (qty > 1) {
        lines.push(`*Valor unitário:* ${formatBRL(unitPrice)}`);
      }
      lines.push(`*Valor total:* *${formatBRL(subtotal)}*`);
    } else {
      lines.push(
        `${index + 1}. *${pieceName}* (${spec}) — ${qty}x ${formatBRL(unitPrice)} = *${formatBRL(subtotal)}*`
      );
    }
  });

  if (items.length > 1) {
    lines.push('');
    lines.push(`*TOTAL DO ORÇAMENTO:* *${formatBRL(grandTotal)}*`);
  }

  if (notes && notes.trim()) {
    lines.push('');
    lines.push(`*Obs.:* ${notes.trim()}`);
  }

  lines.push('');
  lines.push(`_Validade da proposta: ${company.defaultValidity?.trim() || '7 dias'}._`);
  lines.push('────────────────────');
  lines.push(`*${company.name}*`);
  if (company.owner.trim()) lines.push(`Responsável: ${company.owner.trim()}`);
  if (company.whatsapp.trim()) lines.push(`WhatsApp: ${company.whatsapp.trim()}`);
  if (company.instagram.trim()) lines.push(`Instagram: ${company.instagram.trim()}`);

  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
