<div align="center">

<img src="./public/logo.png" alt="Logo 3DL" width="96" />

# 3DL — Calculadora e Precificação FDM

**Calcule custos reais, precifique com segurança e gere orçamentos A4 prontos para o cliente**  
*Disponível 100% online (Web/PWA), no PC (Setup & Portable) e no Android (APK)*

[![Web / GitHub Pages](https://img.shields.io/badge/Web%20%2F%20PWA-Online-8B5CF6?style=for-the-badge)](https://luanssales.github.io/calculadora3d-3DL/)
[![Windows](https://img.shields.io/badge/Windows-Setup%20%26%20Portable-502098?style=for-the-badge)](https://github.com/luanssales/calculadora3d-3DL/releases)
[![Android](https://img.shields.io/badge/Android-Capacitor%20APK-281848?style=for-the-badge)](https://github.com/luanssales/calculadora3d-3DL/releases)
[![Offline First](https://img.shields.io/badge/Dados-100%25%20Local%20%2F%20JSON-181030?style=for-the-badge)](#personalização--dados-salvos)

> *"Saber o custo exato de cada grama, minuto de máquina e taxa de venda é o que separa hobby de operação lucrativa."*  
> **3DL — Soluções em Impressão 3D** · Luan Sales

</div>

---

## O que a Calculadora 3DL faz

- **Orçamento Rápido (1 Item):** cálculo instantâneo por peça ou mesa completa com campos separados de **Horas (`h`)** e **Minutos (`min`)**, peças na mesa, margem de lucro em **porcentagem (`%`)**, custos extras opcionais, barra visual de composição do preço, alerta de pedido mínimo e descontos calculados direto sobre o preço final (**15% e 30%**).
- **Lote / Produção:** planejamento de vários itens no mesmo pedido com 5 cards de resumo no topo (**Faturamento Total**, **Custo Total**, **Lucro Líquido**, **Tempo Total** e **Filamento Total**), além de modos globais para filamento e equipamento.
- **Orçamento A4 & White-Label:** preencha os dados da sua marca/estúdio uma única vez (incluindo logo própria em Base64) para gerar propostas em formato **A4 (`210mm × 297mm`)** com prévia ao vivo, **QR Code automático 100% offline** no rodapé (WhatsApp, Instagram, Pix ou link personalizado com legenda editável), impressão direta no PC (`@media print`), exportação em PDF e resumo rápido para WhatsApp — **sem expor custos internos ou margens ao cliente**.
- **Customização & Temas:** 6 temas prontos (**3DL Padrão**, **Grafite Executivo**, **Azul Cyber Tech**, **Esmeralda Studio**, **Laranja Maker** e **Crimson Dark**), editor completo de cores em tempo real (com cor da Folha A4 sincronizada ou independente) e salvamento de temas personalizados.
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

- **100% Offline (`localStorage`):** todos os cadastros, parâmetros globais, histórico, dados white-label da Folha A4 e temas personalizados ficam salvos localmente no dispositivo.
- **Backup JSON:** exporte e importe um arquivo `.json` completo em **Cadastros → 3DL & Backup** para levar seus dados entre celular e PC.
- **Deploy Automático:** todo `git push` na branch `main` publica automaticamente a versão Web/PWA no **GitHub Pages** via `.github/workflows/deploy.yml`.

---

## Como rodar ou gerar as versões

```bash
# Instalar dependências
npm install

# Rodar em modo desenvolvimento (Web)
npm run dev

# Rodar testes automatizados das fórmulas, A4, temas e QR Code
npm test

# Gerar build de produção (Web / PWA em dist/)
npm run build

# Gerar executáveis do Windows (Calculadora-3DL-Setup.exe + Calculadora-3DL-Portable.exe em release/)
npm run build:desktop

# Gerar somente o executável Portable em release/
npm run build:portable

# Sincronizar projeto Android (Capacitor) e abrir no Android Studio
npm run build:android
npm run android:open
```

> **Atualização 1-clique no Windows:** dê 2 cliques em `ATUALIZAR_TUDO.bat` na raiz do projeto para gerar o **Setup** + **Portable** em `release/` e enviar automaticamente para `origin main` (atualizando o site no GitHub Pages em ~1 minuto).  
> **Dica no PowerShell:** se `npm.ps1` estiver bloqueado pela política de execução do Windows, use `npm.cmd` (ex.: `npm.cmd run build:desktop`).
