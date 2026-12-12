import React, { useEffect, useMemo, useState } from 'react';
import type { AppThemeState, CompanyData, QuoteA4Draft } from '../types';
import {
  generateA4QrDataUrl,
  resolveA4QrPayload,
  resolveA4Theme,
} from '../utils/a4Theme';
import { formatBRL } from '../utils/format';
import { calculateQuoteA4Totals, formatIsoDateBR } from '../utils/whatsapp';

interface QuoteA4SheetProps {
  draft: QuoteA4Draft;
  company: CompanyData;
  appTheme: AppThemeState;
}

/**
 * Folha A4 executiva compacta (210mm x 297mm) com fundo branco puro (#FFFFFF) econômico em tinta,
 * margens internas de ~12mm, tabela compacta para ~10+ itens em 1 folha e rodapé em colunas paralelas.
 */
export const QuoteA4Sheet: React.FC<QuoteA4SheetProps> = ({ draft, company, appTheme }) => {
  const { subtotal, discountAmount, finalTotal } = calculateQuoteA4Totals(draft);
  const theme = useMemo(() => resolveA4Theme(appTheme), [appTheme]);
  const qrPayload = useMemo(() => resolveA4QrPayload(company), [company]);

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!qrPayload.enabled || !qrPayload.value) {
      setQrDataUrl(null);
      return;
    }
    generateA4QrDataUrl(qrPayload.value, theme.darkTitle).then((url) => {
      if (active) setQrDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [qrPayload.enabled, qrPayload.value, theme.darkTitle]);

  const logoSrc = company.logoDataUrl || './logo.png';
  const notesList = [company.defaultNotes.trim(), draft.extraNotes.trim()].filter(Boolean);
  const footerParts = [
    company.name.trim(),
    company.whatsapp.trim(),
    company.instagram.trim(),
    company.cityState.trim(),
  ].filter(Boolean);

  const showQrBlock = qrPayload.enabled && Boolean(qrDataUrl);

  return (
    <article
      className="a4-sheet w-[210mm] min-h-[297mm] bg-white text-[#18181B] flex flex-col font-sans select-text"
      style={{
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact',
      }}
    >
      {/* 1. Barra superior fina em degradê do tema escolhido */}
      <div
        className="w-full h-[2.8mm] shrink-0"
        style={{
          background: `linear-gradient(90deg, ${theme.primary} 0%, ${theme.secondary} 100%)`,
        }}
      />

      {/* 2. CABEÇALHO COMPACTO (~12mm margem lateral) */}
      <header
        className="px-[12mm] pt-[6mm] pb-[4.5mm] flex items-start justify-between gap-4 border-b"
        style={{ borderColor: theme.tintBorder }}
      >
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div
            className="w-[18mm] h-[18mm] rounded-lg p-1 flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: theme.zebraBg,
              borderColor: theme.tintBorder,
            }}
          >
            <img
              src={logoSrc}
              alt={company.name || 'Logotipo'}
              className="max-w-full max-h-full object-contain"
            />
          </div>

          <div className="min-w-0 space-y-0.5">
            <h1
              className="text-[16px] font-extrabold tracking-tight leading-tight"
              style={{ color: theme.darkTitle }}
            >
              {company.name.trim() || 'Estúdio de Impressão 3D'}
            </h1>

            {(company.owner.trim() || company.document.trim()) && (
              <p className="text-[10px] text-[#52525B] leading-tight">
                {[
                  company.owner.trim() ? `Resp.: ${company.owner.trim()}` : '',
                  company.document.trim(),
                ]
                  .filter(Boolean)
                  .join('  •  ')}
              </p>
            )}

            {(company.whatsapp.trim() || company.instagram.trim()) && (
              <p className="text-[10px] text-[#3F3F46] font-medium leading-tight">
                {[
                  company.whatsapp.trim() ? `WhatsApp: ${company.whatsapp.trim()}` : '',
                  company.instagram.trim(),
                ]
                  .filter(Boolean)
                  .join('  •  ')}
              </p>
            )}

            {company.cityState.trim() && (
              <p className="text-[9.5px] text-[#71717A] leading-tight">
                {company.cityState.trim()}
              </p>
            )}
          </div>
        </div>

        <div
          className="shrink-0 min-w-[48mm] rounded-lg px-3.5 py-2 text-right border"
          style={{
            backgroundColor: theme.tintBg,
            borderColor: theme.tintBorder,
          }}
        >
          <p
            className="text-[10px] font-extrabold tracking-[0.16em]"
            style={{ color: theme.primary }}
          >
            ORÇAMENTO
          </p>
          <p
            className="text-[13px] font-bold num-tabular mt-0.5 leading-tight"
            style={{ color: theme.darkTitle }}
          >
            {draft.quoteNumber.trim() || '#ORC-001'}
          </p>
          <div
            className="mt-1 pt-1 border-t space-y-0.5 text-[9.5px] text-[#52525B] num-tabular leading-tight"
            style={{ borderColor: theme.tintBorder }}
          >
            <p>
              Data: <strong className="text-[#18181B]">{formatIsoDateBR(draft.issueDate)}</strong>
            </p>
            <p>
              Validade:{' '}
              <strong className="text-[#18181B]">
                {draft.validity.trim() || company.defaultValidity || '7 dias'}
              </strong>
            </p>
          </div>
        </div>
      </header>

      {/* 3. FAIXA DO CLIENTE COMPACTA */}
      <section
        className="mx-[12mm] mt-[4mm] rounded-lg px-3.5 py-2 grid grid-cols-12 gap-3 border"
        style={{
          backgroundColor: theme.zebraBg,
          borderColor: theme.tintBorder,
        }}
      >
        <div className="col-span-5 min-w-0">
          <p
            className="text-[8.5px] font-bold uppercase tracking-wider"
            style={{ color: theme.primary }}
          >
            Cliente
          </p>
          <p className="text-[11.5px] font-bold text-[#18181B] mt-0.5 truncate leading-tight">
            {draft.clientName.trim() || 'Não informado'}
          </p>
        </div>

        <div className="col-span-4 min-w-0">
          <p
            className="text-[8.5px] font-bold uppercase tracking-wider"
            style={{ color: theme.primary }}
          >
            WhatsApp / Contato
          </p>
          <p className="text-[11px] font-medium text-[#27272A] mt-0.5 truncate num-tabular leading-tight">
            {draft.clientWhatsapp.trim() || '—'}
          </p>
        </div>

        <div className="col-span-3 text-right min-w-0">
          <p
            className="text-[8.5px] font-bold uppercase tracking-wider"
            style={{ color: theme.primary }}
          >
            Prazo de Entrega
          </p>
          <p className="text-[11px] font-semibold text-[#18181B] mt-0.5 truncate leading-tight">
            {draft.deliveryTime.trim() || 'A combinar'}
          </p>
        </div>
      </section>

      {/* 4. TABELA DE ITENS COMPACTA (com sublinha de material/cor abaixo do título) */}
      <section className="mx-[12mm] mt-[4mm]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr
              className="text-white text-[9.5px] uppercase tracking-wider"
              style={{ backgroundColor: theme.darkTitle }}
            >
              <th className="py-1.5 px-2.5 font-semibold text-center w-[11mm] rounded-tl-md">
                Item
              </th>
              <th className="py-1.5 px-2.5 font-semibold">Descrição</th>
              <th className="py-1.5 px-2.5 font-semibold text-center w-[14mm]">Qtd</th>
              <th className="py-1.5 px-2.5 font-semibold text-right w-[27mm]">Valor Unit.</th>
              <th className="py-1.5 px-2.5 font-semibold text-right w-[29mm] rounded-tr-md">
                Total
              </th>
            </tr>
          </thead>
          <tbody
            className="text-[10.5px] border-x border-b"
            style={{ borderColor: theme.tintBorder }}
          >
            {draft.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 px-4 text-center text-[#71717A] italic">
                  Envie uma peça da calculadora ou adicione um item no formulário ao lado.
                </td>
              </tr>
            ) : (
              draft.items.map((item, idx) => {
                const lineTotal = item.quantity * item.unitPrice;
                const specParts = [
                  item.material.trim() ? `Material: ${item.material.trim()}` : '',
                  (item.color ?? '').trim() ? `Cor: ${(item.color ?? '').trim()}` : '',
                ].filter(Boolean);
                return (
                  <tr
                    key={item.id}
                    style={{
                      backgroundColor: idx % 2 === 1 ? theme.zebraBg : '#FFFFFF',
                      borderTop: idx > 0 ? `1px solid ${theme.tintBorder}` : undefined,
                    }}
                  >
                    <td className="py-1.5 px-2.5 text-center text-[#71717A] font-semibold num-tabular align-top">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-1.5 px-2.5 align-top">
                      <p className="font-semibold text-[#18181B] leading-tight">
                        {item.description.trim() || `Item ${idx + 1}`}
                      </p>
                      {specParts.length > 0 && (
                        <p className="text-[9px] text-[#71717A] leading-tight mt-0.5">
                          {specParts.join('  •  ')}
                        </p>
                      )}
                    </td>
                    <td className="py-1.5 px-2.5 text-center font-semibold text-[#27272A] num-tabular align-top">
                      {item.quantity}
                    </td>
                    <td className="py-1.5 px-2.5 text-right text-[#3F3F46] num-tabular align-top">
                      {formatBRL(item.unitPrice)}
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-bold text-[#18181B] num-tabular align-top">
                      {formatBRL(lineTotal)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>

      {/* 5. RODAPÉ EM COLUNAS PARALELAS: Condições/Pix/Obs + QR Code compacto + Totais */}
      <section
        className="mx-[12mm] mt-[4.5mm] pt-[4mm] border-t grid grid-cols-12 gap-3.5 items-start"
        style={{ borderColor: theme.tintBorder }}
      >
        {/* Coluna Esquerda: Condições, Pix e Observações */}
        <div className={showQrBlock ? 'col-span-5 space-y-2' : 'col-span-7 space-y-2'}>
          {company.defaultPaymentTerms.trim() && (
            <div>
              <p
                className="text-[9px] font-bold uppercase tracking-wider"
                style={{ color: theme.darkTitle }}
              >
                Condições de Pagamento
              </p>
              <p className="text-[10px] text-[#3F3F46] mt-0.5 leading-snug">
                {company.defaultPaymentTerms.trim()}
              </p>
            </div>
          )}

          {company.pixKey.trim() && (
            <div
              className="rounded-md px-2.5 py-1.5 border"
              style={{
                backgroundColor: theme.tintBg,
                borderColor: theme.tintBorder,
              }}
            >
              <p
                className="text-[8.5px] font-bold uppercase tracking-wider"
                style={{ color: theme.primary }}
              >
                Chave Pix
              </p>
              <p className="text-[10.5px] font-bold text-[#18181B] mt-0.5 break-all leading-tight">
                {company.pixKey.trim()}
              </p>
            </div>
          )}

          {notesList.length > 0 && (
            <div>
              <p
                className="text-[9px] font-bold uppercase tracking-wider"
                style={{ color: theme.darkTitle }}
              >
                Observações
              </p>
              <div className="mt-0.5 space-y-0.5 text-[9.5px] text-[#52525B] leading-snug whitespace-pre-line">
                {notesList.map((note, idx) => (
                  <p key={idx}>{note}</p>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Coluna Central: QR Code compacto (quando habilitado) */}
        {showQrBlock && qrDataUrl && (
          <div className="col-span-3 flex justify-center">
            <div
              className="rounded-lg p-2 border text-center bg-white w-[28mm]"
              style={{ borderColor: theme.tintBorder }}
            >
              <img
                src={qrDataUrl}
                alt={`QR Code — ${qrPayload.caption}`}
                className="w-[22mm] h-[22mm] mx-auto block"
              />
              <p
                className="text-[8.5px] font-bold mt-1 leading-tight"
                style={{ color: theme.primary }}
              >
                {qrPayload.caption}
              </p>
            </div>
          </div>
        )}

        {/* Coluna Direita: Bloco de Totais */}
        <div className={showQrBlock ? 'col-span-4 space-y-1' : 'col-span-5 space-y-1'}>
          <div className="flex items-center justify-between text-[10.5px] px-1">
            <span className="text-[#52525B]">Subtotal</span>
            <span className="font-semibold text-[#18181B] num-tabular">
              {formatBRL(subtotal)}
            </span>
          </div>

          {discountAmount > 0 && (
            <div className="flex items-center justify-between text-[10.5px] px-1 text-amber-700">
              <span>
                {draft.discountType === 'percent'
                  ? `Desconto (${draft.discountValue}%)`
                  : 'Desconto'}
              </span>
              <span className="font-semibold num-tabular">- {formatBRL(discountAmount)}</span>
            </div>
          )}

          <div
            className="rounded-lg px-3 py-2.5 flex items-center justify-between text-white mt-1"
            style={{
              background: `linear-gradient(90deg, ${theme.primary} 0%, ${theme.secondary} 100%)`,
            }}
          >
            <span className="text-[9.5px] font-bold uppercase tracking-wider text-white/90">
              Total Final
            </span>
            <span className="text-[15px] font-extrabold num-tabular leading-none">
              {formatBRL(finalTotal)}
            </span>
          </div>
        </div>
      </section>

      {/* 6. ASSINATURA / APROVAÇÃO E RODAPÉ INSTITUCIONAL COMPACTO */}
      <footer className="mt-auto px-[12mm] pt-[5mm] pb-[7mm]">
        <div className="grid grid-cols-12 gap-6 items-end pb-[3.5mm]">
          <div className="col-span-7">
            <div className="border-b border-[#B8B0CC] h-6" />
            <p className="text-[9px] text-[#52525B] mt-1">
              Assinatura / Aprovação do Cliente
            </p>
          </div>
          <div className="col-span-5">
            <div className="border-b border-[#B8B0CC] h-6" />
            <p className="text-[9px] text-[#52525B] mt-1">
              Data: ______ / ______ / __________
            </p>
          </div>
        </div>

        <div
          className="pt-2 border-t text-center text-[9px] text-[#71717A]"
          style={{ borderColor: theme.tintBorder }}
        >
          {footerParts.join('  •  ')}
        </div>
      </footer>
    </article>
  );
};
