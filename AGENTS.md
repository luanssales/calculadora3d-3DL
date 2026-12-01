# Instruções Permanentes do Workspace — Calculadora 3DL

## 1. `README.md` Comercial em Estilo Vitrine (Obrigatório)
Toda vez que o usuário pedir uma mudança relevante visível ao usuário final (novo recurso, regra de cálculo, tema, melhoria no Orçamento A4 / QR Code / PDF / WhatsApp ou mudança nos planos Free/Full), **atualize automaticamente o `README.md` junto com a alteração**, seguindo obrigatoriamente:
- **Foco 100% comercial (usuário final/comprador):** nunca colocar instruções de desenvolvedor (`npm run`, `ATUALIZAR_TUDO.bat`, deploy, GitHub Actions, OTA interno ou comandos de build).
- **Estilo Vitrine:** manter cabeçalho e rodapé em HTML limpo centralizado (`<div align="center">`) com `logo.png` e badges `for-the-badge`, corpo em Markdown puro com seções divididas (`---`) e tabela comparativa **Free vs. Full**.
- **Sintaxe limpa:** sem escapes indevidos (`\<`, `\_`, `\&`, `\*`) nem URLs duplicadas em `href`/`src`.

*(Regra detalhada também em `.agents/rules/atualizar-readme.md`.)*

---

## 2. Estrutura Comercial & Operacional do Projeto

- **Site Online (Web/PWA) & OTA Android (GitHub Pages + Releases):**
  - Publicado automaticamente em `https://luanssales.github.io/calculadora3d-3DL/` via GitHub Actions (`.github/workflows/deploy.yml` e `.github/workflows/ota-release.yml`).
  - Atualizações web do app Android são distribuídas via pacote OTA (`public/version.json` + `release/calculadora-3dl-ota.zip`) ao rodar `ATUALIZAR_TUDO.bat`.
- **Licença Vitalícia Offline (HMAC-SHA256):**
  - Modo comercial definitivo: inicia em `free` (`DEFAULT_APP_MODE = 'free'` em `src/config/planConfig.ts`) e desbloqueia permanentemente para **Licença Vitalícia Full** (pagamento único, sem mensalidade) via chave `3DL-XXXX-XXXX-XXXX-XXXX` validada 100% offline em `src/utils/licenseManager.ts` (Web, Windows e Android).
  - A chave ativada fica salva no `localStorage` e é incluída automaticamente na exportação/restauração do Backup JSON.
- **Gerenciador Offline Local de Clientes & Licenças (`admin-licencas/` — privado, no `.gitignore`):**
  - Aberto com 2 cliques em `GERENCIADOR_LICENCAS.bat` (sobe servidor local silencioso em `http://127.0.0.1:4199`, abre o navegador e fecha o terminal automaticamente).
  - Protegido por PIN numérico local, persiste clientes em `admin-licencas/clientes.json`, gera chaves HMAC-SHA256 compatíveis com o app, oferece 3 botões de cópia em 1 clique e exportação/mesclagem em JSON e CSV.
- **Pasta de Entrega Final (`ENTREGA_CLIENTE/` — no `.gitignore`):**
  - Gerada pelo atalho `GERAR_BUILDS_ENTREGA.bat`, que compila o executável único otimizado do Windows Portable (`Calculadora-3DL-Windows.exe`) e copia também o `.apk` Android mais recente (se já compilado no Android Studio) prontos para entrega ao cliente.
- **Atalhos Principais na Raiz:**
  1. `ATUALIZAR_TUDO.bat` — gera OTA, atualiza versão e publica no GitHub (Pages + Release).
  2. `GERENCIADOR_LICENCAS.bat` — abre o gerenciador privado de clientes e chaves no PC.
  3. `GERAR_BUILDS_ENTREGA.bat` — compila o Windows Portable compacto e organiza `ENTREGA_CLIENTE/`.
  *(Scripts auxiliares e utilitários antigos ficam organizados em `scripts/`.)*
