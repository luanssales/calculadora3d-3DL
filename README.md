# Calculadora e Precificação FDM — 3DL

Aplicação multiplataforma desenvolvida para impressão 3D FDM pela **3DL - Soluções em Impressão 3D**, criada para calcular custos reais de produção, definir preços de venda com segurança e gerar orçamentos prontos para o cliente — disponível para uso **100% online (Web/PWA offline)**, no **PC Windows (Instalador e Portable)** e no **Android (APK)**.

---

## Principais Funcionalidades (6 Abas)

- **Rápido (Orçamento Rápido — 1 Item):** cálculo ao vivo por peça ou mesa completa com campos separados de **Horas (`h`)** e **Minutos (`min`)**, peso total da mesa (`g`), peças na mesa, margem de lucro em **porcentagem (`%`)** (com atalhos `50%`, `100%`, `150%`, `200%`), **Custos Extras & Taxas** expansíveis (embalagem, mão de obra/pós-processamento, acessórios e taxa de marketplace/maquininha), barra visual de composição do preço (**Custo vs. Taxas vs. Lucro**), detalhamento interno, divisão **50/50** do lucro líquido, descontos de **15% e 30%** sobre o preço final, alerta de **Pedido Mínimo** e envio direto para **Lote** ou **Orçamento A4**.
- **Lote (Lote / Produção):** planejamento de múltiplos itens no mesmo orçamento com 5 cards de resumo no topo (**Faturamento Total**, **Custo Total**, **Lucro Líquido**, **Tempo Total** e **Filamento Total**), cards no celular / tabela no PC, edição/duplicação de peças, barra rápida de modo global, barra de composição, divisão 50/50, simulação de descontos do lote e botão **Gerar Orçamento A4**.
- **Orçamento A4 (White-Label + QR Code + Impressão):** dividido em 2 sub-abas limpas:
  - **1. Meus Dados (Preencher 1 vez):** upload de logo própria (salva em Base64 no `localStorage`, com opção de restaurar `public/logo.png` padrão), nome da marca/estúdio, responsável, WhatsApp, Instagram/site, cidade/estado, CNPJ/CPF (opcional), Chave Pix, condições de pagamento, validade e observações padrão, além do **QR Code automático 100% offline** (WhatsApp `wa.me/55...`, Instagram, Chave Pix ou Link Personalizado, com legenda editável).
  - **2. Orçamento do Cliente & Folha A4:** número automático editável (`#ORC-AAAA-001` com botão **Novo Nº**), data automática, cliente, WhatsApp do cliente, prazo de entrega, validade, desconto opcional (`R$` ou `%`), edição/adição rápida de itens (`+ Frete`, `+ Modelagem`, `+ Item`), observações extras, **preview ao vivo em formato A4 (`210mm × 297mm`)**, **Imprimir A4 (PC)** (`@media print` dedicado), **Salvar PDF** e **Copiar Resumo WhatsApp** — **sem nunca expor custos internos, energia, depreciação ou margem**.
- **Customização (Temas e Cores):** sistema global por Variáveis CSS (`--bg-main`, `--bg-card`, `--bg-input`, `--color-primary`, `--color-accent`, `--text-main`, `--text-muted`) com **6 temas prontos** (**3DL Padrão — Roxo Neon**, **Grafite Executivo**, **Azul Cyber Tech**, **Esmeralda Studio**, **Laranja Maker** e **Crimson Dark**), **Editor Completo de Cores** (incluindo cor da Folha A4 sincronizada ou independente), **Salvar como Tema** (com aplicar/excluir) e **Restaurar Padrão 3DL**.
- **Cadastros (Cadastros & Configurações):**
  - **Parâmetros Globais:** taxa de energia (`R$ 0,95/kWh`), vida útil de depreciação (`4000h`), margem de perda/falha (`10%`), pedido mínimo sugerido (`R$ 20,00`) e 4 **Modos de Aplicação** (`Global (Todos)`, `Global (Só Filamento)`, `Global (Só Equipamento)` e `Individual`).
  - **Filamentos (CRUD):** cálculo automático de custo por grama; valores iniciais **PLA** (`1000g`, `R$ 110`), **PETG** (`1000g`, `R$ 77`), **FLEX** (`1000g`, `R$ 190`) e **ABS** (`1000g`, `R$ 65`).
  - **Equipamentos (CRUD):** potência (`W`), valor da máquina (`R$`) e depreciação/h automática (`Valor ÷ Vida Útil Global`) ou valor fixo/h manual; valor inicial **Bambu A1 Combo** (`350W`, `R$ 4.000`).
  - **Dados 3DL & Backup Offline (JSON):** salvamento 100% offline em `localStorage` com **Exportar / Importar Backup JSON** (incluindo cadastros, histórico, Meus Dados A4 e temas personalizados).
- **Histórico:** busca por peça, projeto ou cliente, filtro (`Todos`, `Rápido`, `Lote`) e ações **Carregar**, **Duplicar**, **WhatsApp**, **PDF** e **Excluir**.

---

## Como Funcionam os Cálculos

1. **Tempo e peso unitário por peça:**
   - `Tempo Total da Mesa (h) = Horas + (Minutos / 60)`
   - `Tempo por Peça (h) = Tempo Total da Mesa / Peças na Mesa`
   - `Peso por Peça (g) = Peso Total da Mesa / Peças na Mesa`

2. **Custos de impressão:**
   - **Material:** `Peso por Peça (g) × (Preço do Rolo / Peso do Rolo)`
   - **Energia:** `Tempo por Peça (h) × (Potência em W / 1000) × Taxa de Energia (R$/kWh)`
   - **Depreciação:** `Tempo por Peça (h) × Depreciação/h` *(automática = Valor da Máquina ÷ Vida Útil Global, ou valor fixo/h configurado na máquina)*

3. **Margem de perda e custos extras:**
   - **Taxa de Perda:** aplica a Margem de Perda Global; quando `Tempo Total da Mesa > 7h`, aplica no mínimo **10%** (`max(10%, Margem de Perda Global)`).
   - `Custo Base de Impressão = (Material + Energia + Depreciação) × (1 + Taxa de Perda)`
   - `Custo Total Unitário = Custo Base de Impressão + Embalagem + Mão de Obra + Acessórios`

4. **Preço de venda, taxa de marketplace, lucro líquido e descontos:**
   - `Preço Base = Custo Total Unitário × (1 + Margem de Lucro / 100)`
   - `Preço de Venda Final`: se `Taxa Marketplace > 0`, calcula `Preço Base / (1 - Taxa Marketplace / 100)`; caso contrário, usa `Preço Base`.
   - `Lucro Líquido = Preço de Venda Final × (1 - Taxa Marketplace / 100) - Custo Total Unitário`
   - **Divisão do Lucro Líquido:** **50% Fundo de Reinvestimento** e **50% Caixa de Reserva**.
   - **Descontos sobre o Preço de Venda Final:**
     - **15% OFF:** `Preço de Venda Final × 0,85` (mostra o lucro líquido restante).
     - **30% OFF:** `Preço de Venda Final × 0,70` (mostra o lucro líquido restante e **alerta vermelho** se ficar abaixo do custo).
   - **Pedido Mínimo:** exibe alerta visual sempre que o valor final ficar abaixo do mínimo configurado (padrão `R$ 20,00`).

---

## Como Rodar e Gerar Builds

### Pré-requisitos
- **Node.js 20+** (`npm`)
- **Android (APK):** Android Studio + Android SDK configurados
- **Windows (`.exe`):** Windows 10/11 (Electron Builder)

> **Dica no Windows PowerShell:** se a política de execução bloquear `npm.ps1`, use `npm.cmd` no lugar de `npm` (ex.: `npm.cmd run dev`, `npm.cmd run build`).

### 1. Desenvolvimento Local e Testes (Web)

```bash
npm install
npm run dev       # Servidor local (http://localhost:5173)
npm test          # Testes unitários das fórmulas, A4, temas e QR Code
npm run build     # Build de produção em dist/ (base: './')
npm run preview   # Visualizar dist/ localmente
```

### 2. PC Windows — Instalador (`.exe`) e Portable

```bash
npm run desktop:dev     # Testa a janela Electron localmente
npm run build:desktop   # Gera ambos em release/: Setup + Portable
npm run build:portable  # Gera somente o executável Portable em release/
```

Arquivos gerados em `release/`:
- `release/Calculadora-3DL-Setup.exe` (Instalador NSIS x64)
- `release/Calculadora-3DL-Portable.exe` (Executável único portátil, sem instalação)

### 3. Atualização 1-Clique no Windows + Deploy GitHub Pages

- **Deploy automático online:** todo `git push` na branch `main` dispara `.github/workflows/deploy.yml`, que executa `npm ci`, `npm run build` e publica `dist/` (PWA com `manifest.json`, `sw.js` e `.nojekyll`) automaticamente no **GitHub Pages**.
- **Script 1-clique (`ATUALIZAR_TUDO.bat`):** dê 2 cliques no arquivo `ATUALIZAR_TUDO.bat` na raiz do projeto para:
  1. Informar a descrição do commit (ou pressionar Enter para usar data/hora automática);
  2. Gerar `release/Calculadora-3DL-Setup.exe` e `release/Calculadora-3DL-Portable.exe`;
  3. Enviar o código para `origin main` e atualizar o site online automaticamente.

### 4. Android (APK — Capacitor)

```bash
npm run android:init   # Apenas na 1ª vez (cria o projeto nativo android/)
npm run build:android  # Compila dist/ e sincroniza com o projeto Android
npm run android:open   # Abre no Android Studio para gerar o APK
```

---

## Estrutura do Projeto

- `public/logo.png` — Logotipo oficial padrão (cabeçalho, PWA e PDF/A4)
- `public/manifest.json` e `public/sw.js` — Configuração PWA offline-first
- `src/utils/pricing.ts` — Motor exato de cálculo FDM, perda `> 7h`, marketplace, 50/50 e descontos
- `src/utils/appTheme.ts` e `src/utils/a4Theme.ts` — Variáveis CSS globais, presets, paleta A4 e QR Code offline (`qrcode`)
- `src/utils/whatsapp.ts` e `src/utils/pdf.ts` — Exportações limpas para cliente (WhatsApp e PDF/A4)
- `src/utils/storage.ts` — Persistência `localStorage` e Backup JSON
- `src/components/QuoteA4Tab.tsx` e `src/components/QuoteA4Sheet.tsx` — Módulo white-label de Orçamento A4 e `@media print`
- `src/components/CustomizationTab.tsx` — Aba de Customização de temas e cores
- `electron/` — Processo principal e preload do app desktop Windows
- `capacitor.config.ts` — Configuração da build Android
- `.github/workflows/deploy.yml` — Deploy automático no GitHub Pages
- `ATUALIZAR_TUDO.bat` — Atualização 1-clique (Setup + Portable + Push)
