---
trigger: always_on
description: Mantém o README.md automaticamente atualizado no formato comercial de vitrine (voltado ao usuário final e comprador, sem comandos técnicos ou instruções de desenvolvedor) sempre que houver alterações relevantes para o usuário na Calculadora 3DL.
---

# Regra Permanente: README.md Comercial (Estilo Vitrine)

Sempre que houver alterações relevantes voltadas ao usuário final neste projeto (novas funcionalidades, recursos visuais, regras de precificação, temas, melhorias no Orçamento A4/PDF/WhatsApp ou planos Free/Full):

**VOCÊ DEVE atualizar o `README.md` na raiz do projeto automaticamente na mesma entrega**, respeitando obrigatoriamente:
1. **100% Comercial (Zero conteúdo técnico de desenvolvedor):** NUNCA inclua comandos de terminal (`npm run`, `npm install`, `git`), scripts `.bat`, instruções de build, deploy, GitHub Actions, arquitetura interna ou estrutura de pastas/OTA técnico no `README.md`.
2. **Estilo Vitrine preservado:** manter o cabeçalho e o rodapé centralizados em HTML limpo (`<div align="center">`) com `logo.png`, badges `for-the-badge` na paleta 3DL (`#8B5CF6`, `#502098`, `#281848`), citação de impacto, seções em Markdown puro bem divididas (`---`), tabela comparativa **Versão Teste (Free) vs. Versão Completa (Full)**, seção **Como Acessar e Baixar** e contatos oficiais (WhatsApp e Instagram).
3. **HTML e Markdown 100% limpos:** nunca deixar caracteres escapados indevidamente (`\<`, `\_`, `\&`, `\*`, `\#`, `\---`) nem links duplicados dentro de `href` ou `src`.
4. **Fidelidade ao produto:** descrever apenas recursos reais presentes no aplicativo e mencionar brevemente a atualização do `README.md` no resumo final ao usuário.
