# 3DL — Calculadora e Precificação FDM

Aplicação multiplataforma (Web PWA, Android APK e Windows `.exe`) para cálculo de custos, margem de lucro, descontos e propostas comerciais da **3DL - Soluções em Impressão 3D**.

- **100% Offline:** todos os cadastros, parâmetros e histórico ficam salvos em `localStorage`, com exportação e importação de **Backup JSON**.
- **Exportações para o Cliente:** botão **Copiar para WhatsApp** e **Exportar PDF** com `public/logo.png` e dados da 3DL (sem expor custos internos ou margem de lucro).

---

## Pré-requisitos

- **Node.js 20+** (`npm`)
- Para **Android (APK):** Android Studio + Android SDK configurados
- Para **Windows (`.exe`):** Windows 10/11 (Electron Builder)

---

## 1. Instalação e Execução Local

```bash
npm install
npm run dev
```

Acesse no navegador o endereço exibido no terminal (padrão `http://localhost:5173`).

> **Dica no Windows PowerShell:** se o script `npm.ps1` estiver bloqueado pela política de execução, use `npm.cmd` no lugar de `npm` (ex.: `npm.cmd install`, `npm.cmd run dev`, `npm.cmd run build`).

---

## 2. Testes e Build de Produção (Web / PWA)

```bash
# Rodar testes das fórmulas de precificação
npm test

# Gerar build de produção (pasta dist/ com base: './')
npm run build

# Visualizar build de produção localmente
npm run preview
```

### Publicar Online (PWA Offline-First)
A pasta `dist/` já inclui `manifest.json`, `sw.js` (Service Worker) e `logo.png` com caminhos relativos (`base: './'`):
- **Vercel:** importe o repositório, comando de build `npm run build`, diretório de saída `dist`.
- **GitHub Pages:** publique o conteúdo da pasta `dist/` na branch `gh-pages` (ou via GitHub Actions).

---

## 3. Gerar APK Android (Capacitor)

Na **primeira vez**, inicialize o projeto nativo Android:

```bash
npm run android:init
```

Sempre que atualizar o código da calculadora, rode:

```bash
npm run build:android
```

Para abrir no Android Studio e gerar o `.apk` (`Build > Build Bundle(s) / APK(s) > Build APK(s)`):

```bash
npm run android:open
```

---

## 4. Gerar Executável Windows `.exe` (Electron)

Para testar a janela desktop localmente:

```bash
npm run desktop:dev
```

Para gerar o instalador `.exe` **e** o executável **Portable** (sem instalação) na pasta `release/`:

```bash
npm run build:desktop
```

Para gerar **somente** o executável **Portable** (`.exe` único que roda direto sem instalar):

```bash
npm run build:portable
```

---

## Estrutura Principal

- `public/logo.png` — Logotipo oficial 3DL (usado no cabeçalho, PWA e PDF)
- `src/utils/pricing.ts` — Regras exatas de cálculo FDM, perda `> 7h`, taxa de marketplace, divisão 50/50 e descontos 15%/30%
- `src/utils/whatsapp.ts` — Mensagem limpa para o cliente
- `src/utils/pdf.ts` — Proposta comercial em PDF com `jsPDF`
- `electron/` — Processo principal e preload do app desktop Windows
- `capacitor.config.ts` — Configuração do build Android
