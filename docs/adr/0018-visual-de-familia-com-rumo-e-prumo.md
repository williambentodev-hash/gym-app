# ADR-0018: Visual de família com o Rumo e o Prumo

- **Status:** Aceito
- **Data:** 2026-12-29
- **Fase:** 6

## Contexto

O dono do produto tem três aplicativos (Rumo, Prumo e Forja) e pediu que as telas do Forja sigam o layout dos outros dois. Nome e cores do Forja ficam como estão ([ADR-0017](0017-nome-e-marca-forja.md)).

## Decisão

1. **Mantém:** nome, símbolo, laranja, grafite e o tema só escuro.
2. **Adota do Rumo/Prumo:** fonte Manrope; marca e navegação em pílulas no topo a partir de 640 px; barra inferior com ícone em pílula no celular; sobrelinha acima do título; bloco de destaque com um número grande; cartões com raio 24 e borda fina; conteúdo até 1152 px, em duas colunas a partir de 1024 px.
3. **Sem pacote compartilhado:** cada app usa uma tecnologia (Next.js, HTML puro, Expo). O que se compartilha é a especificação, em [identidade-visual.md](../design/identidade-visual.md).
4. **Fonte embarcada** (um arquivo por peso, via `expo-font`), sem serviço externo. O app não espera a fonte para abrir.

## Consequências

- ✅ Os três aplicativos se reconhecem como uma família, e o Forja passa a usar bem a tela do computador.
- ⚠️ `fontWeight` não deve ser usado junto com os tokens de texto: cada peso é uma família, e o navegador engrossaria a letra de novo.
- ⚠️ Mudanças de layout na família precisam ser repetidas em cada app.
