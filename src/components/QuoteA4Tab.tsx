import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  ImagePlus,
  Palette,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePlan } from '../context/PlanContext';
import type { A4QrMode } from '../types';
import {
  A4_QR_MODE_OPTIONS,
  getDefaultQrCaption,
  resolveA4QrPayload,
  resolveA4Theme,
} from '../utils/a4Theme';
import { formatBRL } from '../utils/format';
import { exportQuoteA4PDF } from '../utils/pdf';
import {
  buildQuoteA4WhatsAppMessage,
  calculateQuoteA4Totals,
  copyTextToClipboard,
} from '../utils/whatsapp';
import { ColorCombobox } from './ColorCombobox';
import { PlanGateCard } from './PlanGate';
import { QuoteA4Sheet } from './QuoteA4Sheet';

const A4_WIDTH_PX = 793.7;
const A4_HEIGHT_PX = 1122.5;

function base64ToPdfBlobUrl(base64: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
}

function buildQuotePdfFileName(quoteNumber: string, clientName: string): string {
  const cleanNum = quoteNumber.trim().replace(/[^a-zA-Z0-9_-]+/g, '-');
  const cleanClient = clientName
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 36);
  const parts = ['Orcamento-3DL', cleanNum || null, cleanClient || null].filter(Boolean);
  return `${parts.join('-')}.pdf`;
}

function parseNum(raw: string): number {
  if (raw.trim() === '') return 0;
  const n = Number(raw.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function resizeLogoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler a imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem não suportado.'));
      img.onload = () => {
        const maxSide = 512;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const QuoteA4Tab: React.FC = () => {
  const {
    state,
    setActiveTab,
    quoteA4SubTab,
    setQuoteA4SubTab,
    updateCompany,
    updateQuoteA4,
    generateNextQuoteNumber,
    addQuoteA4Item,
    updateQuoteA4Item,
    removeQuoteA4Item,
    clearQuoteA4Items,
    saveColorMemory,
    removeSavedColor,
    showToast,
  } = useApp();

  const { can } = usePlan();
  const allowQuoteA4 = can('quoteA4WhiteLabel');

  const [exportingPdf, setExportingPdf] = useState(false);
  const [generatingPreview, setGeneratingPreview] = useState(false);
  const [pdfPreview, setPdfPreview] = useState<{
    url: string;
    base64: string;
    fileName: string;
  } | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const previewWrapRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(0.72);

  const isElectronDesktop = Boolean(
    typeof window !== 'undefined' &&
      window.desktop3DL?.isElectron &&
      typeof window.desktop3DL.generateA4Pdf === 'function'
  );

  useEffect(() => {
    return () => {
      if (pdfPreview?.url) {
        URL.revokeObjectURL(pdfPreview.url);
      }
    };
  }, [pdfPreview]);

  const closePdfPreview = () => {
    setPdfPreview((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
  };

  const { subtotal, discountAmount, finalTotal } = calculateQuoteA4Totals(state.quoteA4);
  const activeA4Theme = useMemo(() => resolveA4Theme(state.appTheme), [state.appTheme]);
  const qrPayload = useMemo(() => resolveA4QrPayload(state.company), [state.company]);

  useEffect(() => {
    const el = previewWrapRef.current;
    if (!el || !allowQuoteA4 || quoteA4SubTab !== 'sheet') return;

    const updateScale = () => {
      const availW = el.clientWidth;
      if (availW > 0) {
        setPreviewScale(Math.min(1, availW / A4_WIDTH_PX));
      }
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [allowQuoteA4, quoteA4SubTab]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeLogoToDataUrl(file);
      updateCompany({ logoDataUrl: dataUrl });
      showToast('Logo atualizada com sucesso!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao carregar logo.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleRestoreDefaultLogo = () => {
    updateCompany({ logoDataUrl: null });
    showToast('Logo padrão restaurada.', 'info');
  };

  const handleChangeQrMode = (mode: A4QrMode) => {
    const prevDefault = getDefaultQrCaption(state.company.qrMode);
    const currentCaption = state.company.qrCaption.trim();
    const nextCaption =
      !currentCaption || currentCaption === prevDefault
        ? getDefaultQrCaption(mode)
        : state.company.qrCaption;
    updateCompany({ qrMode: mode, qrCaption: nextCaption });
  };

  const handlePrintA4 = async () => {
    if (!isElectronDesktop || !window.desktop3DL?.generateA4Pdf) {
      window.print();
      return;
    }

    try {
      setGeneratingPreview(true);
      const res = await window.desktop3DL.generateA4Pdf();
      if (!res.ok || !res.base64) {
        showToast(res.error || 'Não foi possível gerar a pré-visualização A4.', 'error');
        return;
      }

      const fileName = buildQuotePdfFileName(state.quoteA4.quoteNumber, state.quoteA4.clientName);
      const url = base64ToPdfBlobUrl(res.base64);
      setPdfPreview((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return { url, base64: res.base64!, fileName };
      });
    } catch {
      showToast('Erro ao gerar a pré-visualização do PDF A4.', 'error');
    } finally {
      setGeneratingPreview(false);
    }
  };

  const handleSavePdfFromPreview = async () => {
    if (!pdfPreview || !window.desktop3DL?.saveA4Pdf) return;
    try {
      setExportingPdf(true);
      const res = await window.desktop3DL.saveA4Pdf(pdfPreview.base64, pdfPreview.fileName);
      if (res.canceled) return;
      if (!res.ok) {
        showToast(res.error || 'Erro ao salvar o PDF A4.', 'error');
        return;
      }
      showToast('PDF do Orçamento A4 salvo com sucesso!');
    } catch {
      showToast('Erro ao salvar o PDF A4.', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleOpenPdfExternal = async () => {
    if (!pdfPreview || !window.desktop3DL?.openA4PdfExternal) return;
    try {
      const res = await window.desktop3DL.openA4PdfExternal(pdfPreview.base64, pdfPreview.fileName);
      if (!res.ok) {
        showToast(res.error || 'Não foi possível abrir o PDF no visualizador do sistema.', 'error');
      }
    } catch {
      showToast('Erro ao abrir o PDF no visualizador do sistema.', 'error');
    }
  };

  const handleSavePdf = async () => {
    try {
      setExportingPdf(true);
      if (isElectronDesktop && window.desktop3DL?.generateA4Pdf && window.desktop3DL?.saveA4Pdf) {
        const gen = await window.desktop3DL.generateA4Pdf();
        if (!gen.ok || !gen.base64) {
          showToast(gen.error || 'Erro ao gerar o PDF A4.', 'error');
          return;
        }
        const fileName = buildQuotePdfFileName(state.quoteA4.quoteNumber, state.quoteA4.clientName);
        const saved = await window.desktop3DL.saveA4Pdf(gen.base64, fileName);
        if (saved.canceled) return;
        if (!saved.ok) {
          showToast(saved.error || 'Erro ao salvar o PDF A4.', 'error');
          return;
        }
        showToast('PDF do Orçamento A4 salvo com sucesso!');
        return;
      }

      await exportQuoteA4PDF(state.quoteA4, state.company, state.appTheme);
      showToast('PDF do Orçamento A4 salvo com sucesso!');
    } catch {
      showToast('Erro ao gerar o PDF A4.', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleCopyWhatsApp = async () => {
    if (state.quoteA4.items.length === 0) {
      showToast('Adicione pelo menos 1 item antes de copiar.', 'warning');
      return;
    }
    const text = buildQuoteA4WhatsAppMessage(state.quoteA4, state.company);
    const ok = await copyTextToClipboard(text);
    showToast(
      ok ? 'Resumo do orçamento copiado para o WhatsApp!' : 'Falha ao copiar.',
      ok ? 'success' : 'error'
    );
  };

  const currentLogoSrc = state.company.logoDataUrl || './logo.png';

  if (!allowQuoteA4) {
    return <PlanGateCard feature="quoteA4WhiteLabel" />;
  }

  return (
    <div className="space-y-5">
      {/* Navegação das 2 Sub-abas Limpas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setQuoteA4SubTab('company')}
            className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              quoteA4SubTab === 'company' ? 'pill-active' : 'pill-inactive'
            }`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>1. Meus Dados (Preencher 1 vez)</span>
          </button>

          <button
            type="button"
            onClick={() => setQuoteA4SubTab('sheet')}
            className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              quoteA4SubTab === 'sheet' ? 'pill-active' : 'pill-inactive'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>2. Orçamento do Cliente & Folha A4</span>
            {state.quoteA4.items.length > 0 && (
              <span className="px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-white/20 text-white num-tabular">
                {state.quoteA4.items.length}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('custom')}
          className="btn-secondary-3dl min-h-[40px] px-3.5 py-2 text-xs"
          title="Personalizar cores do app e da Folha A4"
        >
          <span
            className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/25"
            style={{
              background: `linear-gradient(90deg, ${activeA4Theme.primary}, ${activeA4Theme.secondary})`,
            }}
          />
          <Palette className="w-3.5 h-3.5 text-[var(--color-accent)]" />
          <span>Tema: {activeA4Theme.name}</span>
        </button>
      </div>

      {/* SUB-ABA 1: MEUS DADOS (WHITE-LABEL — PREENCHER 1 VEZ) */}
      {quoteA4SubTab === 'company' && (
        <div className="space-y-5">
          <section className="card-3dl p-5 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-main)]">
                  Meus Dados (Preencher 1 vez)
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Salvo automaticamente no dispositivo e incluído no Backup JSON para preencher todos os seus orçamentos A4.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuoteA4SubTab('sheet')}
                className="btn-primary-3dl"
              >
                Ir para Folha A4
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Upload de Logo White-Label */}
            <div className="card-3dl-subtle p-4 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-20 h-20 rounded-2xl bg-white p-2 border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                <img
                  src={currentLogoSrc}
                  alt="Preview da logo"
                  className="max-w-full max-h-full object-contain"
                />
              </div>

              <div className="flex-1 space-y-1">
                <p className="text-sm font-bold text-[var(--text-main)]">
                  Logo da Empresa / Estúdio
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Envie sua própria imagem (PNG ou JPG) para personalizar a folha A4 e o PDF. Fica salva em Base64 offline.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="btn-primary-3dl min-h-[40px] px-3.5 py-2 text-xs"
                  >
                    <ImagePlus className="w-4 h-4" />
                    Enviar Logo Própria
                  </button>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />

                  {state.company.logoDataUrl && (
                    <button
                      type="button"
                      onClick={handleRestoreDefaultLogo}
                      className="btn-secondary-3dl min-h-[40px] px-3.5 py-2 text-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restaurar logo.png padrão
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Campos da Marca */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2 lg:col-span-2">
                <label className="label-3dl" htmlFor="wl-name">
                  Nome da Marca / Estúdio
                </label>
                <input
                  id="wl-name"
                  type="text"
                  value={state.company.name}
                  onChange={(e) => updateCompany({ name: e.target.value })}
                  placeholder="Ex: 3DL - Soluções em Impressão 3D"
                  className="input-3dl"
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="wl-owner">
                  Responsável
                </label>
                <input
                  id="wl-owner"
                  type="text"
                  value={state.company.owner}
                  onChange={(e) => updateCompany({ owner: e.target.value })}
                  placeholder="Ex: Luan Sales"
                  className="input-3dl"
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="wl-whatsapp">
                  WhatsApp / Telefone
                </label>
                <input
                  id="wl-whatsapp"
                  type="text"
                  value={state.company.whatsapp}
                  onChange={(e) => updateCompany({ whatsapp: e.target.value })}
                  placeholder="(19) 99272-3145"
                  className="input-3dl"
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="wl-insta">
                  Instagram / Site
                </label>
                <input
                  id="wl-insta"
                  type="text"
                  value={state.company.instagram}
                  onChange={(e) => updateCompany({ instagram: e.target.value })}
                  placeholder="@luanssales"
                  className="input-3dl"
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="wl-city">
                  Cidade / Estado
                </label>
                <input
                  id="wl-city"
                  type="text"
                  value={state.company.cityState}
                  onChange={(e) => updateCompany({ cityState: e.target.value })}
                  placeholder="Ex: Campinas - SP"
                  className="input-3dl"
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="wl-doc">
                  CNPJ ou CPF (Opcional)
                </label>
                <input
                  id="wl-doc"
                  type="text"
                  value={state.company.document}
                  onChange={(e) => updateCompany({ document: e.target.value })}
                  placeholder="00.000.000/0001-00"
                  className="input-3dl"
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="wl-pix">
                  Chave Pix
                </label>
                <input
                  id="wl-pix"
                  type="text"
                  value={state.company.pixKey}
                  onChange={(e) => updateCompany({ pixKey: e.target.value })}
                  placeholder="Telefone, E-mail, CPF/CNPJ ou Aleatória"
                  className="input-3dl"
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="wl-validity">
                  Validade Padrão do Orçamento
                </label>
                <input
                  id="wl-validity"
                  type="text"
                  value={state.company.defaultValidity}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateCompany({ defaultValidity: val });
                    updateQuoteA4({ validity: val });
                  }}
                  placeholder="Ex: 7 dias"
                  className="input-3dl"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="label-3dl" htmlFor="wl-payment">
                  Condições de Pagamento Padrão
                </label>
                <input
                  id="wl-payment"
                  type="text"
                  value={state.company.defaultPaymentTerms}
                  onChange={(e) => updateCompany({ defaultPaymentTerms: e.target.value })}
                  placeholder="Ex: 50% na aprovação e 50% na entrega"
                  className="input-3dl"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="label-3dl" htmlFor="wl-notes">
                  Observações Padrão
                </label>
                <textarea
                  id="wl-notes"
                  rows={2}
                  value={state.company.defaultNotes}
                  onChange={(e) => updateCompany({ defaultNotes: e.target.value })}
                  placeholder="Ex: Cores sujeitas à disponibilidade de estoque."
                  className="input-3dl min-h-[76px] resize-y"
                />
              </div>
            </div>
          </section>

          {/* QR Code Automático no Rodapé do A4 */}
          <section className="card-3dl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[var(--primary-soft-bg)] border border-[var(--border-strong)] flex items-center justify-center shrink-0">
                  <QrCode className="w-4 h-4 text-[var(--color-accent-soft)]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-main)]">
                    QR Code Automático no Rodapé do A4
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Gerado 100% offline na impressão e no PDF para facilitar o contato ou pagamento do cliente.
                  </p>
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none px-3.5 py-2 rounded-xl bg-[var(--bg-card-subtle)] border border-[var(--border-subtle)]">
                <input
                  type="checkbox"
                  checked={state.company.qrEnabled}
                  onChange={(e) => updateCompany({ qrEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[var(--color-accent)] rounded cursor-pointer"
                />
                <span className="text-xs font-semibold text-[var(--text-main)]">
                  {state.company.qrEnabled ? 'QR Code Ativo' : 'QR Code Desativado'}
                </span>
              </label>
            </div>

            {state.company.qrEnabled && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {A4_QR_MODE_OPTIONS.map((opt) => {
                    const selected = state.company.qrMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleChangeQrMode(opt.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'bg-[var(--primary-soft-bg)] border-[var(--color-accent)] shadow-glow-sm'
                            : 'bg-[var(--bg-card-subtle)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <p className="text-xs font-bold text-[var(--text-main)]">{opt.label}</p>
                        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                          {opt.defaultCaption}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label-3dl" htmlFor="wl-qr-caption">
                      Legenda Curta Abaixo do QR Code
                    </label>
                    <input
                      id="wl-qr-caption"
                      type="text"
                      value={state.company.qrCaption}
                      onChange={(e) => updateCompany({ qrCaption: e.target.value })}
                      placeholder="Ex: Fale no WhatsApp ou Pague via Pix"
                      className="input-3dl"
                    />
                  </div>

                  {state.company.qrMode === 'custom' && (
                    <div>
                      <label className="label-3dl" htmlFor="wl-qr-custom">
                        Link Personalizado do QR Code
                      </label>
                      <input
                        id="wl-qr-custom"
                        type="url"
                        value={state.company.qrCustomUrl}
                        onChange={(e) => updateCompany({ qrCustomUrl: e.target.value })}
                        placeholder="https://meusite.com.br/catalogo"
                        className="input-3dl"
                      />
                    </div>
                  )}
                </div>

                {qrPayload.value ? (
                  <div className="card-3dl-subtle px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--text-muted)]">
                      Destino codificado (
                      <strong className="text-[var(--color-accent-soft)]">
                        {qrPayload.caption}
                      </strong>
                      ):
                    </span>
                    <code className="text-[var(--color-accent-soft)] bg-[var(--bg-input)] px-2.5 py-1 rounded-lg break-all">
                      {qrPayload.value}
                    </code>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-100 text-xs">
                    <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>{qrPayload.missingHint}</span>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUB-ABA 2: ORÇAMENTO DO CLIENTE & FOLHA A4 */}
      {quoteA4SubTab === 'sheet' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Coluna Esquerda: Formulário Enxuto */}
          <section className="xl:col-span-5 card-3dl p-4 sm:p-5 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--text-main)]">Dados do Orçamento</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Preenchimento rápido — a folha A4 atualiza ao vivo
                </p>
              </div>
              <button
                type="button"
                onClick={generateNextQuoteNumber}
                title="Gerar próximo número de orçamento"
                className="btn-secondary-3dl min-h-[36px] px-3 py-1.5 text-xs"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                Novo Nº
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="label-3dl" htmlFor="a4-number">
                  Nº Orçamento
                </label>
                <input
                  id="a4-number"
                  type="text"
                  value={state.quoteA4.quoteNumber}
                  onChange={(e) => updateQuoteA4({ quoteNumber: e.target.value })}
                  className="input-3dl text-sm font-semibold num-tabular"
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="a4-date">
                  Data
                </label>
                <input
                  id="a4-date"
                  type="date"
                  value={state.quoteA4.issueDate}
                  onChange={(e) => updateQuoteA4({ issueDate: e.target.value })}
                  className="input-3dl text-sm num-tabular"
                />
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="label-3dl" htmlFor="a4-validity">
                  Validade
                </label>
                <input
                  id="a4-validity"
                  type="text"
                  value={state.quoteA4.validity}
                  onChange={(e) => updateQuoteA4({ validity: e.target.value })}
                  placeholder="7 dias"
                  className="input-3dl text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label-3dl" htmlFor="a4-client">
                  Nome do Cliente
                </label>
                <input
                  id="a4-client"
                  type="text"
                  value={state.quoteA4.clientName}
                  onChange={(e) => updateQuoteA4({ clientName: e.target.value })}
                  placeholder="Ex: Maria Souza"
                  className="input-3dl"
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="a4-client-wpp">
                  WhatsApp do Cliente (Opcional)
                </label>
                <input
                  id="a4-client-wpp"
                  type="text"
                  value={state.quoteA4.clientWhatsapp}
                  onChange={(e) => updateQuoteA4({ clientWhatsapp: e.target.value })}
                  placeholder="(19) 99999-9999"
                  className="input-3dl"
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="a4-delivery">
                  Prazo de Produção / Entrega
                </label>
                <input
                  id="a4-delivery"
                  type="text"
                  value={state.quoteA4.deliveryTime}
                  onChange={(e) => updateQuoteA4({ deliveryTime: e.target.value })}
                  placeholder="Ex: 3 dias úteis"
                  className="input-3dl"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]"
                    htmlFor="a4-discount"
                  >
                    Desconto (Opcional)
                  </label>
                  <div className="inline-flex rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] p-0.5">
                    <button
                      type="button"
                      onClick={() => updateQuoteA4({ discountType: 'fixed' })}
                      className={`px-2 py-0.5 text-[11px] font-bold rounded-md cursor-pointer ${
                        state.quoteA4.discountType === 'fixed'
                          ? 'bg-[var(--color-primary)] text-white'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      R$
                    </button>
                    <button
                      type="button"
                      onClick={() => updateQuoteA4({ discountType: 'percent' })}
                      className={`px-2 py-0.5 text-[11px] font-bold rounded-md cursor-pointer ${
                        state.quoteA4.discountType === 'percent'
                          ? 'bg-[var(--color-primary)] text-white'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      %
                    </button>
                  </div>
                </div>
                <input
                  id="a4-discount"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.5"
                  value={state.quoteA4.discountValue || ''}
                  onChange={(e) => updateQuoteA4({ discountValue: parseNum(e.target.value) })}
                  placeholder="0"
                  className="input-3dl num-tabular"
                />
              </div>
            </div>

            {/* Lista Compacta de Itens */}
            <div className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent-soft)]">
                  Itens do Orçamento ({state.quoteA4.items.length})
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      addQuoteA4Item({ description: 'Frete / Entrega', quantity: 1, unitPrice: 15 })
                    }
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--color-accent-soft)] hover:border-[var(--color-accent)] cursor-pointer"
                  >
                    + Frete
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addQuoteA4Item({
                        description: 'Taxa de Modelagem 3D',
                        quantity: 1,
                        unitPrice: 40,
                      })
                    }
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--color-accent-soft)] hover:border-[var(--color-accent)] cursor-pointer"
                  >
                    + Modelagem
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuoteA4Item()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Item
                  </button>
                </div>
              </div>

              {state.quoteA4.items.length === 0 ? (
                <div className="card-3dl-subtle p-4 text-center text-xs text-[var(--text-muted)]">
                  Nenhum item ainda. Clique em <strong>&ldquo;Gerar Orçamento A4&rdquo;</strong> na
                  calculadora ou adicione manualmente acima.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {state.quoteA4.items.map((item, idx) => (
                    <div key={item.id} className="card-3dl-subtle p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-[var(--color-accent)] num-tabular w-5 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <input
                          type="text"
                          aria-label={`Descrição do item ${idx + 1}`}
                          value={item.description}
                          onChange={(e) =>
                            updateQuoteA4Item(item.id, { description: e.target.value })
                          }
                          placeholder="Descrição do item..."
                          className="input-3dl min-h-[38px] py-1.5 text-sm flex-1"
                        />
                        <button
                          type="button"
                          onClick={() => removeQuoteA4Item(item.id)}
                          aria-label={`Remover item ${idx + 1}`}
                          className="p-2 rounded-lg bg-red-950/50 hover:bg-red-700/70 text-red-300 hover:text-white transition-colors shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-12 gap-2 items-center pl-7">
                        <div className="col-span-6">
                          <input
                            type="text"
                            aria-label={`Material do item ${idx + 1}`}
                            value={item.material}
                            onChange={(e) =>
                              updateQuoteA4Item(item.id, { material: e.target.value })
                            }
                            placeholder="Material (ex: PLA)"
                            className="input-3dl min-h-[36px] py-1 px-2.5 text-xs"
                          />
                        </div>
                        <div className="col-span-6">
                          <ColorCombobox
                            id={`a4-item-color-${item.id}`}
                            ariaLabel={`Cor do item ${idx + 1}`}
                            value={item.color ?? ''}
                            onChange={(nextColor) =>
                              updateQuoteA4Item(item.id, { color: nextColor })
                            }
                            savedColors={state.savedColors}
                            onSaveColor={saveColorMemory}
                            onRemoveSavedColor={removeSavedColor}
                            placeholder="Cor (opc.)"
                            compact
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-12 gap-2 items-center pl-7">
                        <div className="col-span-5">
                          <input
                            type="number"
                            inputMode="numeric"
                            min="1"
                            step="1"
                            aria-label={`Quantidade do item ${idx + 1}`}
                            value={item.quantity || ''}
                            onChange={(e) =>
                              updateQuoteA4Item(item.id, {
                                quantity: Math.max(1, Math.floor(parseNum(e.target.value)) || 1),
                              })
                            }
                            placeholder="Qtd"
                            className="input-3dl min-h-[36px] py-1 px-2.5 text-xs text-center num-tabular"
                          />
                        </div>
                        <div className="col-span-7">
                          <input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.5"
                            aria-label={`Valor unitário do item ${idx + 1}`}
                            value={item.unitPrice || ''}
                            onChange={(e) => {
                              const nextPrice = parseNum(e.target.value);
                              const hasAutoRef = typeof item.autoUnitPrice === 'number';
                              updateQuoteA4Item(item.id, {
                                unitPrice: nextPrice,
                                isManualPrice: hasAutoRef
                                  ? Math.abs(nextPrice - item.autoUnitPrice!) > 0.009
                                  : item.isManualPrice,
                              });
                            }}
                            placeholder="R$ Unit."
                            className="input-3dl min-h-[36px] py-1 px-2.5 text-xs text-right num-tabular"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pl-7 text-[11px] text-[var(--color-accent-soft)] num-tabular">
                        <div className="flex items-center gap-1.5">
                          {item.isManualPrice && (
                            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-amber-500/20 text-amber-200 border border-amber-400/40">
                              Manual
                            </span>
                          )}
                          {item.isManualPrice && typeof item.autoUnitPrice === 'number' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateQuoteA4Item(item.id, {
                                  unitPrice: item.autoUnitPrice!,
                                  isManualPrice: false,
                                })
                              }
                              className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)] hover:text-white underline cursor-pointer"
                              title={`Voltar ao preço automático (${formatBRL(item.autoUnitPrice)})`}
                            >
                              <RotateCcw className="w-3 h-3" />
                              Voltar ao automático ({formatBRL(item.autoUnitPrice)})
                            </button>
                          )}
                        </div>
                        <div className="text-right">
                          {item.quantity > 1 && (
                            <span className="text-[var(--text-muted)] mr-2">
                              Unit.:{' '}
                              <strong className="text-[var(--text-main)]">
                                {formatBRL(item.unitPrice)}
                              </strong>
                            </span>
                          )}
                          <span>
                            {item.quantity > 1 ? `Total (${item.quantity}x):` : 'Subtotal:'}{' '}
                            <strong className="ml-0.5 text-[var(--text-main)]">
                              {formatBRL(item.quantity * item.unitPrice)}
                            </strong>
                          </span>
                        </div>
                      </div>
                      {typeof item.unitCost === 'number' &&
                        item.unitCost > 0 &&
                        item.unitPrice < item.unitCost - 0.0001 && (
                          <div className="ml-7 inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-red-200 bg-red-950/70 border border-red-500/50 px-2 py-0.5 rounded-lg num-tabular">
                            <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                            <span>
                              Unitário ({formatBRL(item.unitPrice)}) abaixo do custo unitário (
                              {formatBRL(item.unitCost)})
                            </span>
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              )}

              {state.quoteA4.items.length > 0 && (
                <div className="card-3dl-subtle px-3.5 py-2.5 flex items-center justify-between text-xs num-tabular">
                  <div className="space-x-3 text-[var(--text-muted)]">
                    <span>Sub: {formatBRL(subtotal)}</span>
                    {discountAmount > 0 && (
                      <span className="text-amber-300">Desc: -{formatBRL(discountAmount)}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-[var(--text-main)]">
                      Total: {formatBRL(finalTotal)}
                    </span>
                    <button
                      type="button"
                      onClick={clearQuoteA4Items}
                      className="text-[11px] text-red-300 hover:text-red-200 underline cursor-pointer"
                    >
                      Limpar
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="label-3dl" htmlFor="a4-extra-notes">
                Observações Extras para este Cliente (Opcional)
              </label>
              <textarea
                id="a4-extra-notes"
                rows={2}
                value={state.quoteA4.extraNotes}
                onChange={(e) => updateQuoteA4({ extraNotes: e.target.value })}
                placeholder="Ex: Peça na cor preto fosco com acabamento reforçado..."
                className="input-3dl min-h-[70px] resize-y text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handlePrintA4}
                disabled={generatingPreview}
                className="btn-primary-3dl w-full sm:col-span-2 disabled:opacity-60"
              >
                <Printer className="w-4 h-4" />
                {generatingPreview
                  ? 'Gerando pré-visualização A4...'
                  : isElectronDesktop
                    ? 'Visualizar / Imprimir A4 (PDF)'
                    : 'Imprimir A4 (PC)'}
              </button>

              <button
                type="button"
                onClick={handleSavePdf}
                disabled={exportingPdf}
                className="btn-secondary-3dl w-full disabled:opacity-60"
              >
                <FileDown className="w-4 h-4 text-[var(--color-accent)]" />
                {exportingPdf ? 'Gerando PDF...' : 'Salvar PDF'}
              </button>

              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="btn-whatsapp-3dl w-full"
              >
                <Copy className="w-4 h-4" />
                Copiar Resumo WhatsApp
              </button>
            </div>
          </section>

          {/* Coluna Direita: Preview ao Vivo da Folha A4 */}
          <section className="xl:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent-soft)]">
                Preview ao Vivo — Folha A4 (210mm × 297mm)
              </span>
              <span className="text-[11px] text-[var(--text-muted)] num-tabular">
                Escala {Math.round(previewScale * 100)}%
              </span>
            </div>

            <div
              ref={previewWrapRef}
              className="w-full rounded-2xl bg-[var(--bg-input)] border border-[var(--border-subtle)] p-2 sm:p-4 overflow-hidden flex justify-center"
            >
              <div
                style={{
                  width: `${A4_WIDTH_PX * previewScale}px`,
                  height: `${A4_HEIGHT_PX * previewScale}px`,
                }}
                className="relative shrink-0 shadow-[0_18px_45px_-12px_rgba(0,0,0,0.75)] rounded-sm overflow-hidden"
              >
                <div
                  style={{
                    transform: `scale(${previewScale})`,
                    transformOrigin: 'top left',
                    width: `${A4_WIDTH_PX}px`,
                    minHeight: `${A4_HEIGHT_PX}px`,
                  }}
                >
                  <QuoteA4Sheet
                    draft={state.quoteA4}
                    company={state.company}
                    appTheme={state.appTheme}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Modal de Pré-visualização Real do PDF A4 (Electron Desktop) */}
      {pdfPreview && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Pré-visualização do PDF A4"
        >
          <div className="w-full max-w-5xl h-[90vh] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] shadow-2xl flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-[var(--text-main)] truncate">
                  Pré-visualização do Orçamento A4 (PDF)
                </h3>
                <p className="text-[11px] text-[var(--text-muted)] truncate">
                  {pdfPreview.fileName} — use os controles do visualizador para imprimir ou salve o PDF
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSavePdfFromPreview}
                  disabled={exportingPdf}
                  className="btn-primary-3dl min-h-[38px] px-3 py-1.5 text-xs disabled:opacity-60"
                >
                  <FileDown className="w-4 h-4" />
                  {exportingPdf ? 'Salvando...' : 'Salvar PDF'}
                </button>

                <button
                  type="button"
                  onClick={handleOpenPdfExternal}
                  className="btn-secondary-3dl min-h-[38px] px-3 py-1.5 text-xs"
                  title="Abrir no visualizador de PDF padrão do Windows para imprimir"
                >
                  <ExternalLink className="w-4 h-4 text-[var(--color-accent)]" />
                  Abrir no Leitor / Imprimir
                </button>

                <button
                  type="button"
                  onClick={closePdfPreview}
                  className="btn-secondary-3dl min-h-[38px] px-2.5 py-1.5 text-xs"
                  aria-label="Fechar pré-visualização"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-zinc-900 overflow-hidden">
              <iframe
                src={pdfPreview.url}
                title="Pré-visualização do Orçamento A4 em PDF"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
