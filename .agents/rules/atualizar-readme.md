---
trigger: always_on
description: Mantém o README.md automaticamente sincronizado com qualquer mudança funcional, campo, fórmula, tema ou comando do projeto Calculadora 3DL.
---

# Regra Permanente: Atualização Automática do README.md

Sempre que o usuário solicitar qualquer alteração neste projeto que envolva:
- Nova funcionalidade, aba, sub-aba ou fluxo de tela;
- Novo campo, cadastro, parâmetro global ou valor padrão;
- Alteração ou inclusão de fórmula de cálculo, regra de perda, taxa ou desconto;
- Novo tema, opção de customização visual ou configuração do Orçamento A4 / QR Code / PDF / WhatsApp;
- Novo script no `package.json`, comando de build, workflow de deploy ou automação (`.bat`, GitHub Actions, Electron, Capacitor, PWA);

**VOCÊ DEVE atualizar o `README.md` na raiz do projeto automaticamente na mesma entrega**, sem esperar o usuário pedir, garantindo que:
1. O `README.md` reflita fielmente o comportamento exato do código atual (sem informações desatualizadas ou divergentes);
2. A formatação Markdown permaneça limpa (sem barras invertidas escapando `*`, `#`, `` ` `` ou `-`);
3. A menção à atualização do `README.md` conste brevemente no resumo final entregue ao usuário.
