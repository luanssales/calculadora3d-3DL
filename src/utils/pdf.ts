import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AppThemeState, CompanyData, QuoteA4Draft } from '../types';
import {
  generateA4QrDataUrl,
  resolveA4QrPayload,
  resolveA4Theme,
} from './a4Theme';
import { formatBRL, formatDateOnly } from './format';
import {
  calculateQuoteA4Totals,
  formatIsoDateBR,
  type ClientQuotePayload,
} from './whatsapp';

async function loadLogoDataUrl(
  customLogoDataUrl?: string | null
): Promise<{ dataUrl: string; ratio: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 709;
        canvas.height = img.naturalHeight || 777;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          ratio: canvas.width / canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => {
      if (customLogoDataUrl) {
        // Fallback para logo padrão caso Base64 falhe
        loadLogoDataUrl(null).then(resolve);
      } else {
        resolve(null);
      }
    };
    img.src = customLogoDataUrl || './logo.png';
  });
}

function sanitizeFilename(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_ ]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 40);
}

/**
 * Gera PDF executivo A4 fiel à Folha A4 (fundo branco econômico em tinta,
 * faixa roxa superior, logo white-label, dados cliente, tabela, totais, Pix e assinatura).
 */
export async function exportQuoteA4PDF(
  draft: QuoteA4Draft,
  company: CompanyData,
  appTheme: AppThemeState
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 12;
  const contentW = pageWidth - marginX * 2;

  const theme = resolveA4Theme(appTheme);
  const qrPayload = resolveA4QrPayload(company);
  const [pr, pg, pb] = theme.primaryRgb;
  const [sr, sg, sb] = theme.secondaryRgb;
  const [dr, dg, db] = theme.darkTitleRgb;
  const [tr, tg, tb] = theme.tintBgRgb;
  const [br, bg, bb] = theme.tintBorderRgb;
  const [zr, zg, zb] = theme.zebraBgRgb;

  // Barra superior fina degradê do tema escolhido
  const stripeSteps = 24;
  const stepW = pageWidth / stripeSteps;
  for (let i = 0; i < stripeSteps; i++) {
    const t = i / (stripeSteps - 1);
    const r = Math.round(pr + (sr - pr) * t);
    const g = Math.round(pg + (sg - pg) * t);
    const b = Math.round(pb + (sb - pb) * t);
    doc.setFillColor(r, g, b);
    doc.rect(i * stepW, 0, stepW + 0.3, 3.4, 'F');
  }

  // Cabeçalho Branco Executivo
  let cursorY = 12;
  const logo = await loadLogoDataUrl(company.logoDataUrl);
  let companyTextX = marginX;

  if (logo) {
    const maxH = 22;
    const maxW = 28;
    let logoW = maxH * logo.ratio;
    let logoH = maxH;
    if (logoW > maxW) {
      logoW = maxW;
      logoH = logoW / logo.ratio;
    }
    const logoY = cursorY + (maxH - logoH) / 2;
    doc.addImage(logo.dataUrl, 'PNG', marginX, logoY, logoW, logoH);
    companyTextX = marginX + logoW + 5;
  }

  // Bloco direito: ORÇAMENTO + Número + Data + Validade
  const metaBoxW = 58;
  const metaBoxX = pageWidth - marginX - metaBoxW;
  doc.setFillColor(tr, tg, tb);
  doc.setDrawColor(br, bg, bb);
  doc.roundedRect(metaBoxX, cursorY - 1, metaBoxW, 25, 2.5, 2.5, 'FD');

  doc.setTextColor(pr, pg, pb);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('ORÇAMENTO', metaBoxX + metaBoxW - 4, cursorY + 5, { align: 'right' });

  doc.setTextColor(dr, dg, db);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(draft.quoteNumber.trim() || '#ORC-001', metaBoxX + metaBoxW - 4, cursorY + 10.5, {
    align: 'right',
  });

  doc.setTextColor(82, 82, 91);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Data: ${formatIsoDateBR(draft.issueDate)}`, metaBoxX + metaBoxW - 4, cursorY + 16, {
    align: 'right',
  });
  doc.text(
    `Validade: ${draft.validity.trim() || company.defaultValidity || '7 dias'}`,
    metaBoxX + metaBoxW - 4,
    cursorY + 20.5,
    { align: 'right' }
  );

  // Dados da empresa à esquerda
  const maxCompanyTextW = metaBoxX - companyTextX - 4;
  doc.setTextColor(dr, dg, db);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  const titleLines = doc.splitTextToSize(
    company.name.trim() || 'Estúdio de Impressão 3D',
    maxCompanyTextW
  );
  doc.text(titleLines[0] || '', companyTextX, cursorY + 4.5);

  doc.setTextColor(63, 63, 70);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  const companyMetaLines = [
    [company.owner.trim() ? `Resp.: ${company.owner.trim()}` : '', company.document.trim()]
      .filter(Boolean)
      .join('  •  '),
    [
      company.whatsapp.trim() ? `WhatsApp: ${company.whatsapp.trim()}` : '',
      company.instagram.trim(),
    ]
      .filter(Boolean)
      .join('  •  '),
    company.cityState.trim(),
  ].filter(Boolean);

  companyMetaLines.forEach((line, idx) => {
    doc.text(line, companyTextX, cursorY + 10.5 + idx * 4.5, {
      maxWidth: maxCompanyTextW,
    });
  });

  cursorY += 30;

  // Linha divisória sutil
  doc.setDrawColor(br, bg, bb);
  doc.setLineWidth(0.35);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 5;

  // Faixa discreta de Dados do Cliente
  doc.setFillColor(zr, zg, zb);
  doc.setDrawColor(br, bg, bb);
  doc.roundedRect(marginX, cursorY, contentW, 17, 2, 2, 'FD');

  doc.setTextColor(pr, pg, pb);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('CLIENTE', marginX + 4, cursorY + 5.5);
  doc.text('CONTATO / WHATSAPP', marginX + 82, cursorY + 5.5);
  doc.text('PRAZO DE ENTREGA', pageWidth - marginX - 4, cursorY + 5.5, { align: 'right' });

  doc.setTextColor(24, 24, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(draft.clientName.trim() || 'Não informado', marginX + 4, cursorY + 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(draft.clientWhatsapp.trim() || '—', marginX + 82, cursorY + 12);
  doc.text(draft.deliveryTime.trim() || 'A combinar', pageWidth - marginX - 4, cursorY + 12, {
    align: 'right',
  });

  cursorY += 23;

  // Tabela de Itens compacta (Item, Descrição + sublinha Material/Cor, Qtd, Valor Unit., Total)
  const tableRows = draft.items.map((item, idx) => {
    const specParts = [
      item.material.trim() ? `Material: ${item.material.trim()}` : '',
      (item.color ?? '').trim() ? `Cor: ${(item.color ?? '').trim()}` : '',
    ].filter(Boolean);
    const title = item.description.trim() || `Item ${idx + 1}`;
    const descText = specParts.length > 0 ? `${title}\n${specParts.join(' • ')}` : title;
    return [
      String(idx + 1).padStart(2, '0'),
      descText,
      String(item.quantity),
      formatBRL(item.unitPrice),
      formatBRL(item.quantity * item.unitPrice),
    ];
  });

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [['Item', 'Descrição', 'Qtd', 'Valor Unit.', 'Total']],
    body:
      tableRows.length > 0
        ? tableRows
        : [['—', 'Nenhum item adicionado', '0', 'R$ 0,00', 'R$ 0,00']],
    theme: 'striped',
    headStyles: {
      fillColor: [dr, dg, db],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.2,
      cellPadding: 2.2,
    },
    bodyStyles: {
      textColor: [24, 24, 27],
      fontSize: 8.2,
      cellPadding: 2.0,
      valign: 'middle',
    },
    alternateRowStyles: {
      fillColor: [zr, zg, zb],
    },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 32, halign: 'right' },
      4: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
    },
    styles: {
      lineColor: [br, bg, bb],
      lineWidth: 0.2,
    },
  });

  const afterTableY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ??
    cursorY + 30;

  // Rodapé em colunas paralelas: Condições/Pix/Obs + QR Code compacto + Totais
  const { subtotal, discountAmount, finalTotal } = calculateQuoteA4Totals(draft);
  let infoSectionY = afterTableY + 6;
  if (infoSectionY > pageHeight - 62) {
    doc.addPage();
    infoSectionY = 18;
  }

  doc.setDrawColor(br, bg, bb);
  doc.setLineWidth(0.25);
  doc.line(marginX, infoSectionY - 2.5, pageWidth - marginX, infoSectionY - 2.5);

  const qrDataUrl =
    qrPayload.enabled && qrPayload.value
      ? await generateA4QrDataUrl(qrPayload.value, theme.darkTitle)
      : null;

  const totBoxW = 62;
  const totBoxX = pageWidth - marginX - totBoxW;
  const qrCardW = qrDataUrl ? 28 : 0;
  const qrBoxX = qrDataUrl ? totBoxX - qrCardW - 5 : totBoxX;
  const leftBlockW = qrDataUrl ? qrBoxX - marginX - 5 : totBoxX - marginX - 6;
  let leftY = infoSectionY + 2;

  if (company.defaultPaymentTerms.trim()) {
    doc.setTextColor(dr, dg, db);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('CONDIÇÕES DE PAGAMENTO', marginX, leftY);
    doc.setTextColor(63, 63, 70);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    const payLines = doc.splitTextToSize(company.defaultPaymentTerms.trim(), leftBlockW);
    doc.text(payLines, marginX, leftY + 3.8);
    leftY += 3.8 + payLines.length * 3.4 + 2;
  }

  if (company.pixKey.trim()) {
    doc.setFillColor(tr, tg, tb);
    doc.setDrawColor(br, bg, bb);
    doc.roundedRect(marginX, leftY, leftBlockW, 10, 1.8, 1.8, 'FD');
    doc.setTextColor(pr, pg, pb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text('CHAVE PIX', marginX + 3, leftY + 3.8);
    doc.setTextColor(24, 24, 27);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(company.pixKey.trim(), marginX + 3, leftY + 8, { maxWidth: leftBlockW - 6 });
    leftY += 13;
  }

  const notesList = [company.defaultNotes.trim(), draft.extraNotes.trim()].filter(Boolean);
  if (notesList.length > 0) {
    doc.setTextColor(dr, dg, db);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('OBSERVAÇÕES', marginX, leftY + 0.5);
    doc.setTextColor(82, 82, 91);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    const obsLines = doc.splitTextToSize(notesList.join('\n'), leftBlockW);
    doc.text(obsLines, marginX, leftY + 4.3);
  }

  // QR Code compacto no centro
  if (qrDataUrl) {
    const qrBoxY = infoSectionY;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(br, bg, bb);
    doc.roundedRect(qrBoxX, qrBoxY, qrCardW, 30, 2, 2, 'FD');
    doc.addImage(qrDataUrl, 'PNG', qrBoxX + 3, qrBoxY + 2, 22, 22);
    doc.setTextColor(pr, pg, pb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.text(qrPayload.caption, qrBoxX + qrCardW / 2, qrBoxY + 27.5, { align: 'center' });
  }

  // Bloco de Totais à direita
  const totalsY = infoSectionY;
  doc.setFontSize(8.2);
  doc.setTextColor(82, 82, 91);
  doc.setFont('helvetica', 'normal');
  doc.text('Subtotal:', totBoxX + 1.5, totalsY + 3.5);
  doc.setTextColor(24, 24, 27);
  doc.text(formatBRL(subtotal), totBoxX + totBoxW - 1.5, totalsY + 3.5, { align: 'right' });

  let totalBarY = totalsY + 6.5;
  if (discountAmount > 0) {
    doc.setTextColor(180, 83, 9);
    const discLabel =
      draft.discountType === 'percent' ? `Desconto (${draft.discountValue}%):` : 'Desconto:';
    doc.text(discLabel, totBoxX + 1.5, totalsY + 8.5);
    doc.text(`- ${formatBRL(discountAmount)}`, totBoxX + totBoxW - 1.5, totalsY + 8.5, {
      align: 'right',
    });
    totalBarY = totalsY + 11.5;
  }

  doc.setFillColor(pr, pg, pb);
  doc.roundedRect(totBoxX, totalBarY, totBoxW, 11.5, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('TOTAL FINAL', totBoxX + 3.5, totalBarY + 7);
  doc.setFontSize(11.5);
  doc.text(formatBRL(finalTotal), totBoxX + totBoxW - 3.5, totalBarY + 7.5, { align: 'right' });

  // Rodapé Profissional com Linha de Assinatura / Aprovação
  const sigY = pageHeight - 28;
  doc.setDrawColor(180, 174, 204);
  doc.setLineWidth(0.3);
  doc.line(marginX, sigY, marginX + 82, sigY);
  doc.line(pageWidth - marginX - 48, sigY, pageWidth - marginX, sigY);

  doc.setTextColor(82, 82, 91);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Assinatura / Aprovação do Cliente', marginX, sigY + 4.5);
  doc.text('Data: ____/____/______', pageWidth - marginX - 48, sigY + 4.5);

  const footerY = pageHeight - 10;
  doc.setDrawColor(br, bg, bb);
  doc.line(marginX, footerY - 4, pageWidth - marginX, footerY - 4);
  doc.setTextColor(113, 113, 122);
  doc.setFontSize(7.8);
  const footerParts = [company.name, company.whatsapp, company.instagram, company.cityState].filter(
    (p) => p && p.trim()
  );
  doc.text(footerParts.join('  •  '), pageWidth / 2, footerY, { align: 'center' });

  const fileTag = sanitizeFilename(
    `${draft.quoteNumber || 'Orcamento'}-${draft.clientName || 'Cliente'}`
  );
  doc.save(`${fileTag || 'Orcamento-A4'}.pdf`);
}

/**
 * Gera proposta comercial rápida em PDF a partir do Orçamento Rápido / Lote / Histórico.
 */
export async function exportQuotePDF(payload: ClientQuotePayload): Promise<void> {
  const { title, clientName, notes, items, company } = payload;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;

  // Cabeçalho institucional 3DL (#181030 com barra neon #8B5CF6)
  doc.setFillColor(24, 16, 48);
  doc.rect(0, 0, pageWidth, 40, 'F');

  doc.setFillColor(139, 92, 246);
  doc.rect(0, 40, pageWidth, 1.5, 'F');

  const logo = await loadLogoDataUrl(company.logoDataUrl);
  let textStartX = marginX;
  if (logo) {
    const logoH = 24;
    const logoW = Math.min(32, logoH * logo.ratio);
    doc.addImage(logo.dataUrl, 'PNG', marginX, 8, logoW, logoH);
    textStartX = marginX + logoW + 5;
  }

  doc.setTextColor(248, 248, 248);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(company.name || '3DL - Soluções em Impressão 3D', textStartX, 17);

  doc.setTextColor(196, 181, 253);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Proposta Comercial — Impressão 3D FDM', textStartX, 23.5);

  doc.setTextColor(232, 226, 248);
  doc.setFontSize(8.5);
  const rightX = pageWidth - marginX;
  const contactLines = [
    company.owner ? `Resp.: ${company.owner}` : '',
    company.whatsapp ? `WhatsApp: ${company.whatsapp}` : '',
    company.instagram ? `Instagram: ${company.instagram}` : '',
  ].filter(Boolean);

  contactLines.forEach((line, idx) => {
    doc.text(line, rightX, 14 + idx * 5.2, { align: 'right' });
  });

  let cursorY = 49;
  doc.setFillColor(245, 243, 255);
  doc.setDrawColor(216, 206, 248);
  doc.roundedRect(marginX, cursorY, pageWidth - marginX * 2, 20, 2.5, 2.5, 'FD');

  doc.setTextColor(80, 32, 152);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('CLIENTE', marginX + 4, cursorY + 6.5);
  doc.text('PROJETO', marginX + 68, cursorY + 6.5);
  doc.text('EMISSÃO', pageWidth - marginX - 46, cursorY + 6.5);
  doc.text('VALIDADE', pageWidth - marginX - 20, cursorY + 6.5);

  doc.setTextColor(30, 24, 52);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(clientName?.trim() || 'A definir', marginX + 4, cursorY + 13.5);
  doc.text(
    (
      title?.trim() ||
      (items.length === 1
        ? items[0].input.description.trim() || 'Peça Sob Demanda'
        : 'Lote de Peças 3D')
    ).slice(0, 32),
    marginX + 68,
    cursorY + 13.5
  );
  doc.text(formatDateOnly(), pageWidth - marginX - 46, cursorY + 13.5);
  doc.text(company.defaultValidity?.trim() || '7 dias', pageWidth - marginX - 20, cursorY + 13.5);

  cursorY += 27;

  const grandTotal = items.reduce((sum, item) => sum + item.result.plateFinalPrice, 0);
  const totalPieces = items.reduce((sum, item) => sum + item.result.piecesPerPlate, 0);

  const tableRows = items.map(({ input, result }, index) => [
    String(index + 1),
    input.description.trim() || `Peça ${index + 1}`,
    result.effectiveFilament?.name ?? 'FDM',
    String(result.piecesPerPlate),
    formatBRL(result.finalPrice),
    formatBRL(result.plateFinalPrice),
  ]);

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [['#', 'Descrição da Peça', 'Material', 'Qtd.', 'Unitário', 'Subtotal']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [40, 24, 72],
      textColor: [248, 248, 248],
      fontStyle: 'bold',
      fontSize: 9,
      halign: 'left',
      cellPadding: 3.5,
    },
    bodyStyles: {
      textColor: [30, 24, 52],
      fontSize: 9,
      cellPadding: 3.5,
    },
    alternateRowStyles: {
      fillColor: [249, 248, 255],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 26, halign: 'center' },
      3: { cellWidth: 16, halign: 'center' },
      4: { cellWidth: 30, halign: 'right' },
      5: { cellWidth: 32, halign: 'right', fontStyle: 'bold' },
    },
    styles: {
      lineColor: [224, 218, 244],
      lineWidth: 0.2,
    },
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ??
    cursorY + 30;

  const boxW = 78;
  const boxX = pageWidth - marginX - boxW;
  let totalY = finalY + 8;

  if (totalY > pageHeight - 55) {
    doc.addPage();
    totalY = 20;
  }

  doc.setFillColor(80, 32, 152);
  doc.roundedRect(boxX, totalY, boxW, 22, 2.5, 2.5, 'F');

  doc.setTextColor(221, 214, 254);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(`TOTAL (${totalPieces} ${totalPieces === 1 ? 'PEÇA' : 'PEÇAS'})`, boxX + 5, totalY + 7);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(formatBRL(grandTotal), boxX + boxW - 5, totalY + 16.5, { align: 'right' });

  doc.setTextColor(80, 32, 152);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('CONDIÇÕES E OBSERVAÇÕES', marginX, totalY + 5);

  doc.setTextColor(71, 65, 92);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const obsLines = doc.splitTextToSize(
    notes?.trim() ||
      company.defaultNotes?.trim() ||
      'Peças fabricadas sob demanda em impressão 3D FDM com acabamento revisado.',
    pageWidth - marginX * 2 - boxW - 8
  );
  doc.text(obsLines, marginX, totalY + 10.5);

  const footerY = pageHeight - 12;
  doc.setDrawColor(216, 206, 248);
  doc.line(marginX, footerY - 4, pageWidth - marginX, footerY - 4);
  doc.setTextColor(110, 102, 138);
  doc.setFontSize(8);
  doc.text(
    `${company.name}  •  ${company.whatsapp}  •  ${company.instagram}`,
    pageWidth / 2,
    footerY,
    { align: 'center' }
  );

  const label = sanitizeFilename(
    clientName?.trim() || title?.trim() || items[0]?.input.description || 'Proposta'
  );
  const dateStamp = new Date().toISOString().slice(0, 10);
  doc.save(`Orcamento-3DL-${label || 'Proposta'}-${dateStamp}.pdf`);
}
