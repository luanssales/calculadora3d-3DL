---
trigger: always_on
description: Mantém o README.md automaticamente sincronizado e no estilo vitrine (cabeçalho centralizado com badges, citação curta, listas objetivas, seções bem divididas e blocos de comando) sempre que houver alterações relevantes na Calculadora 3DL.
---

# Regra Permanente: Atualização Automática e Estilo Vitrine do README.md

Sempre que o usuário solicitar qualquer alteração relevante neste projeto que envolva:
- Nova funcionalidade, aba, sub-aba ou fluxo de tela;
- Novo campo, cadastro, parâmetro global ou valor padrão;
- Alteração ou inclusão de fórmula de cálculo, regra de perda, taxa ou desconto;
- Novo tema, opção de customização visual ou configuração do Orçamento A4 / QR Code / PDF / WhatsApp;
- Novo script no `package.json`, comando de build, workflow de deploy ou automação (`.bat`, GitHub Actions, Electron, Capacitor, PWA);

**VOCÊ DEVE atualizar o `README.md` na raiz do projeto automaticamente na mesma entrega**, sem esperar o usuário pedir, respeitando obrigatoriamente:
1. **Estilo Vitrine preservado:** manter o cabeçalho centralizado (`<div align="center">`) com logo, título, subtítulo, badges `shields.io`, citação curta em destaque, divisores (`---`), listas objetivas, seções bem divididas e blocos de comando limpos (` ```bash `);
2. **Fidelidade 100% ao código:** refletir exatamente as funções, fórmulas, temas, nomes de artefatos e scripts atuais (sem divergências ou informações obsoletas);
3. **Markdown limpo:** nunca deixar escapes indevidos (`\*`, `\#`, `\``, `\---`, `\<`) nem blocos de código sem fechamento;
4. **Resumo final:** mencionar brevemente a atualização do `README.md` na resposta entregue ao usuário.
