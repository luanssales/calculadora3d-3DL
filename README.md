<div align="center">

<img src="./public/logo.png" alt="Logo 3DL" width="96" />

# 3DL — Calculadora e Precificação FDM

**Calcule custos reais, precifique com segurança e gere orçamentos A4 prontos para o cliente**  
*Disponível 100% online (Web/PWA), no PC (Setup & Portable) e no Android (APK com OTA)*

[![Web / GitHub Pages](https://img.shields.io/badge/Web%20%2F%20PWA-Online-8B5CF6?style=for-the-badge)](https://luanssales.github.io/calculadora3d-3DL/)
[![Windows](https://img.shields.io/badge/Windows-Setup%20%26%20Portable-502098?style=for-the-badge)](https://github.com/luanssales/calculadora3d-3DL/releases)
[![Android](https://img.shields.io/badge/Android-Capacitor%20APK%20%2B%20OTA-281848?style=for-the-badge)](#atualização-ota-android--capacitor)
[![Offline First](https://img.shields.io/badge/Dados-100%25%20Local%20%2F%20JSON-181030?style=for-the-badge)](#personalização--dados-salvos)

> *"Saber o custo exato de cada grama, minuto de máquina e taxa de venda é o que separa hobby de operação lucrativa."*  
> **3DL — Soluções em Impressão 3D** · Luan Sales

</div>

---

## O que a Calculadora 3DL faz

- **Orçamento Rápido (1 Item):** cálculo instantâneo por peça ou mesa completa com campos separados de **Horas (`h`)** e **Minutos (`min`)**, peças na mesa, margem de lucro em **porcentagem (`%`)**, custos extras opcionais, barra visual de composição do preço, alerta de pedido mínimo e descontos calculados direto sobre o preço final (**15% e 30%**).
- **Lote / Produção:** planejamento de vários itens no mesmo pedido com 5 cards de resumo no topo (**Faturamento Total**, **Custo Total**, **Lucro Líquido**, **Tempo Total** e **Filamento Total**), além de modos globais para filamento e equipamento.
- **Orçamento A4 & White-Label:** preencha os dados da sua marca/estúdio uma única vez (incluindo logo própria em Base64) para gerar propostas em formato **A4 (`210mm × 297mm`)** com prévia ao vivo, **QR Code automático 100% offline** no rodapé (WhatsApp, Instagram, Pix ou link personalizado com legenda editável), impressão direta no PC (`@media print`), exportação em PDF e resumo rápido para WhatsApp — **sem expor custos internos ou margens ao cliente**.
- **Customização & Temas:** 6 temas prontos (**3DL Padrão**, **Grafite Executivo**, **Azul Cyber Tech**, **Esmeralda Studio**, **Laranja Maker** e **Crimson Dark**), editor completo de cores em tempo real (com cor da Folha A4 sincronizada ou independente), salvamento de temas personalizados e painel de **Atualização OTA**.
- **Cadastros & Regras Financeiras:** CRUD de filamentos (**PLA**, **PETG**, **FLEX**, **ABS** e personalizados) e impressoras (**Bambu A1 Combo** e personalizadas, com potência em W, valor da máquina e depreciação automática ou fixa/h), margem de perda/falha (incluindo regra automática `> 7h`), pedido mínimo sugerido e divisão do lucro líquido em **50% Fundo de Reinvestimento** e **50% Caixa de Reserva**.
- **Histórico de Orçamentos:** busca e filtros por tipo (`Rápido` ou `Lote`) para salvar, carregar, duplicar, copiar para WhatsApp, exportar PDF ou excluir propostas.

---

## Como os cálculos funcionam

1. **Tempo e peso por peça:** converte `Horas + (Minutos / 60)` e divide o tempo e o peso total da mesa pela quantidade de peças na mesa.
2. **Custo de material:** `(Peso por peça em g) × (Preço do rolo / Peso do rolo em g)`.
3. **Custo de energia:** `(Tempo por peça em h) × (Potência em W / 1000) × (Taxa R$/kWh)`.
4. **Custo de depreciação:** `(Tempo por peça em h) × (Depreciação/h do equipamento)` *(automática = Valor da máquina ÷ Vida útil global, ou valor fixo/h manual)*.
5. **Perda, extras, margem e taxas:** aplica a margem de perda/falha (garantindo no mínimo **10%** quando o tempo total da mesa ultrapassa **7h**), soma os custos extras unitários (embalagem, mão de obra/pós-processamento e acessórios), aplica a margem de lucro em **%** e realiza o ajuste de taxa de marketplace/maquininha para preservar a margem líquida.
6. **Lucro 50/50 e descontos reais:** divide o **lucro líquido** igualmente (**50% Reinvestimento / 50% Caixa de Reserva**) e calcula **15% OFF** e **30% OFF** diretamente sobre o **preço de venda final**, exibindo o lucro líquido restante e alerta vermelho caso fique abaixo do custo.

---

## Personalização & Dados Salvos

- **100% Offline (`localStorage`):** todos os cadastros, parâmetros globais, histórico, dados white-label da Folha A4 e temas personalizados ficam salvos localmente no dispositivo — e são preservados intactos após atualizações OTA no Android.
- **Backup JSON:** exporte e importe um arquivo `.json` completo em **Cadastros → 3DL, Backup & OTA** para levar seus dados entre celular e PC.
- **Deploy Automático:** todo `git push` na branch `main` publica automaticamente a versão Web/PWA (incluindo `public/version.json` em `dist/version.json`) no **GitHub Pages** via `.github/workflows/deploy.yml`.

---

## Atualização OTA (Android / Capacitor)

O APK Android utiliza `@capgo/capacitor-updater` em modo **100% self-hosted** (`autoUpdate: false`, sem nuvem externa): consulta `version.json` no **GitHub Pages** e baixa o pacote `calculadora-3dl-ota.zip` direto da **Release mais recente no GitHub**, com validação **SHA-256** e rollback automático para o bundle embutido em caso de falha.

### Como publicar uma nova atualização OTA (sem gerar novo APK)

1. Rode `npm run build:ota` (lê a versão atual do `package.json`) ou `npm run build:ota -- --bump` (incrementa automaticamente a versão do `package.json` e o `buildCode` em `ota.config.json`):
   - Compila `dist/` (`npm run build`);
   - Compacta o conteúdo de `dist/` em `release/calculadora-3dl-ota.zip`;
   - Atualiza `public/version.json` e copia para `dist/version.json` com `bundleUrl` apontando para:
     `https://github.com/luanssales/calculadora3d-3DL/releases/latest/download/calculadora-3dl-ota.zip`
2. Envie o código para `main` (o `ATUALIZAR_TUDO.bat` já faz `build:ota` + `build:desktop` + `git push origin main`, publicando `version.json` no GitHub Pages automaticamente).
3. Anexe `release/calculadora-3dl-ota.zip` na **Release mais recente** do repositório no GitHub (junto com os `.exe`, se desejar).
4. **No celular Android:** ao abrir o app, a checagem roda silenciosamente em segundo plano (timeout curto de 5s; sem erro se estiver offline). Também é possível verificar manualmente em **Customização** ou **Cadastros → 3DL, Backup & OTA** pelo botão **"Verificar atualização"**.

### Quando é obrigatório gerar e instalar um novo `.apk`

Atualizações OTA atualizam toda a interface web (HTML, CSS, JS, fórmulas, telas, temas e Orçamento A4), mas **exigem recompilar e instalar um novo `.apk`** quando houver mudanças nativas:
- **Primeira vez** após adicionar o suporte OTA (`@capgo/capacitor-updater`);
- Inclusão, remoção ou atualização de plugins nativos do Capacitor;
- Mudanças em `AndroidManifest.xml`, permissões nativas, ícone/splash screen nativos, `appId`, Gradle ou versão do SDK Android.
- Nesses casos, incremente também `minNativeBuildCode` em `ota.config.json` para o aplicativo alertar quem usa APK antigo que é necessário instalar o novo `.apk`.

---

## Como rodar ou gerar as versões

```bash
# Instalar dependências
npm install

# Rodar em modo desenvolvimento (Web)
npm run dev

# Rodar testes automatizados (fórmulas, A4, temas, QR Code e motor OTA)
npm test

# Gerar build de produção (Web / PWA em dist/)
npm run build

# Gerar pacote OTA (release/calculadora-3dl-ota.zip + public/version.json + dist/version.json)
npm run build:ota

# Incrementar versão automaticamente (patch + buildCode) e gerar pacote OTA
npm run build:ota:bump

# Gerar executáveis do Windows (Calculadora-3DL-Setup.exe + Calculadora-3DL-Portable.exe em release/)
npm run build:desktop

# Gerar somente o executável Portable em release/
npm run build:portable

# Sincronizar projeto Android (Capacitor) e abrir no Android Studio
npm run build:android
npm run android:open
```

> **Atualização 1-clique no Windows:** dê 2 cliques em `ATUALIZAR_TUDO.bat` na raiz do projeto para gerar `release/calculadora-3dl-ota.zip` + `public/version.json`, atualizar o **Setup** + **Portable** em `release/` e enviar automaticamente para `origin main` (atualizando o site Web/PWA e `version.json` no GitHub Pages em ~1 minuto).  
> **Dica no PowerShell:** se `npm.ps1` estiver bloqueado pela política de execução do Windows, use `npm.cmd` (ex.: `npm.cmd run build:ota`).
