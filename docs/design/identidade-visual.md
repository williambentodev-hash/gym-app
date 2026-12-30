# Identidade visual

> Direção do dono do produto (2026-11-19): **clean, premium, minimalista, padrão Apple**. Paleta de app de treino: **preto e laranja**, com um preto **"menos preto"**: grafite, nunca `#000` puro.

## Princípios

1. **Conteúdo primeiro.** Poucos elementos por tela, muito respiro. Durante a execução do treino, o número (carga, repetições, timer) é o protagonista.
2. **Profundidade por tom, não por sombra.** Superfícies sobem de nível clareando o grafite, como no modo escuro do iOS. Sombras quase inexistentes.
3. **Laranja é intenção.** O acento marca **a próxima ação** e o progresso (botão primário, série atual, recorde). Se tudo é laranja, nada é.
4. **Feito para a academia.** Alvos de toque ≥ 44 pt, contraste alto, leitura com o braço esticado e a mão suada.

## Paleta (tema escuro, padrão)

| Token | Valor | Uso |
|---|---|---|
| `fundo` | `#121214` | Fundo das telas: grafite, o "preto menos preto" |
| `superficie` | `#1C1C1F` | Cartões, listas |
| `superficieElevada` | `#26262A` | Folhas, campos, cartão em destaque |
| `separador` | `#2E2E33` | Linhas finas (hairline) |
| `texto` | `#F5F5F7` | Texto principal (branco "Apple", não puro) |
| `textoSecundario` | `#A1A1A8` | Rótulos, metadados |
| `textoTerciario` | `#6E6E76` | Placeholders, desabilitado |
| `acento` | `#FF7A1A` | Laranja principal: ação primária, série atual, progresso |
| `acentoPressionado` | `#E8650A` | Estado pressionado |
| `acentoSuave` | `rgba(255,122,26,0.14)` | Fundo de chips e realces discretos |
| `textoSobreAcento` | `#121214` | Texto em botões laranja |
| `sucesso` | `#30D158` | Série concluída, sincronizado |
| `alerta` | `#FFD60A` | Pendente de sincronização |
| `erro` | `#FF453A` | Erros, ações destrutivas |

**Decisão de acessibilidade:** texto **escuro** sobre o laranja, não branco. Branco sobre `#FF7A1A` tem contraste ~2,6:1 e reprova no WCAG AA. O grafite `#121214` sobre o laranja passa de 7:1. O laranja sobre o fundo grafite também passa de 7:1, então serve como cor de texto e ícone.

## Tipografia

**Manrope**, a mesma do Rumo e do Prumo ([ADR-0018](../adr/0018-visual-de-familia-com-rumo-e-prumo.md)), embarcada no app em quatro pesos. Cada peso é uma família: use os tokens de `tipo` ou `fonte`, nunca `fontWeight`.

| Estilo | Tamanho / peso | Uso |
|---|---|---|
| `sobrelinha` | 11 / 700, maiúsculas, laranja | Linha acima do título |
| `tituloGrande` | 34 (28 no celular) / 800 | Título da tela |
| `titulo` | 21 / 700 | Título de cartão |
| `subtitulo` | 18 / 700 | Seções |
| `destaque` | 16 / 700 | Itens e botões |
| `corpo` | 16 / 600 | Linhas de lista |
| `apoio` | 15 / 400 | Texto corrido |
| `nota` | 13 / 400 | Metadados |
| `numeroGrande` | 48 / 800, algarismos tabulares | Carga, repetições, timer, distância |

Números sempre com **algarismos tabulares** (`fontVariant: ['tabular-nums']`), para não "dançarem" quando o timer muda.

## Espaçamento, forma e layout

- Grade de **4 pt**: 4, 8, 12, 16, 24, 32. Margem lateral das telas: 20.
- Raios: **28** (bloco de destaque), **24** (cartões), **18** (blocos internos), **12** (botões e campos), **999** (pílulas).
- Cartões com borda fina (`separador`), sem sombra.
- Navegação: barra inferior até 640 px, com **no máximo quatro itens**; marca e pílulas no topo a partir daí. Conta sempre no canto superior direito. Partes de uma mesma área (Fichas e Progresso) são trocadas por um seletor no topo da tela.
- Largura máxima: 1152 nas abas (duas colunas a partir de 1024), 720 em leitura e formulários.

## Movimento

Transições curtas e com mola suave (~250 ms). Respeitar o "reduzir movimento" do sistema. Feedback háptico leve ao concluir uma série ou bater um recorde (Android e iOS).

## Implementação

Os tokens viram um módulo de tema único no app (`apps/app/src/ui/tema.ts`), e **nenhuma cor ou tamanho solto** aparece nos componentes. O tema claro fica para depois do MVP: a estrutura de tokens já permite adicioná-lo sem mexer nos componentes.

## Marca

**Nome:** Forja. **Símbolo:** kettlebell laranja com uma seta para cima vazada no corpo (o peso + a progressão de carga). Decisão e trade-offs em [ADR-0017](../adr/0017-nome-e-marca-forja.md).

- Fonte única: `scripts/marca/gerar-icones.mjs`. Para mudar o ícone, edite o desenho e rode `pnpm marca:gerar`; nunca edite os PNGs à mão.
- O símbolo usa um degradê vertical sutil `#FF9A4D` → `acento` → `acentoPressionado` (metal em brasa). Na interface, o laranja continua **chapado**: o degradê é exclusivo da marca.
- Sempre sobre grafite (`fundo`), nunca sobre branco. Versão monocromática: silhueta branca, para os ícones temáticos do Android.
- O mesmo script gera os ícones da web instalada (`apps/app/public/icones/`), usados pelo `manifest.json`. Se o desenho mudar, mude também o nome dos arquivos: o celular guarda o ícone antigo pelo endereço.
- SVGs de referência em `apps/app/assets/marca/`.
