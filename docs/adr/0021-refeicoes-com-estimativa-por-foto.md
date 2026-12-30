# ADR-0021: Refeições e calorias, com estimativa por foto

- **Status:** Aceito
- **Data:** 2026-12-30
- **Relacionados:** [ADR-0015](0015-ia-especialista-em-treino.md) (a IA propõe, o domínio decide), [ADR-0016](0016-ia-gratuita-workers-ai.md) (IA gratuita), [ADR-0018](0018-visual-de-familia-com-rumo-e-prumo.md) (navegação)

## Contexto

O dono do produto quer registrar as calorias das refeições. Quando não dá para pesar a comida, uma foto do prato deve bastar, com a maior precisão possível. A barra inferior já tinha cinco itens; um sexto a deixaria apertada.

## Decisão

1. **Contexto próprio `nutricao`.** Cada refeição é um evento com os itens inteiros: nome, gramas e nutrientes **da porção**, copiados na hora. Atualizar a tabela não muda o passado.
2. **As calorias vêm de uma tabela, não da IA.** São 633 alimentos: TACO 4ª ed. (NEPA/UNICAMP) e um complemento do USDA FoodData Central. A tabela é gerada por `scripts/alimentos/gerar.ts` e vai dentro do app, então a busca funciona sem internet.
3. **A IA só diz o que é e quanto pesa.** Ela escolhe o item por código curto (`T001`…) e dá o peso com mínimo e máximo. Só quando nada da tabela serve, usa os próprios valores por 100 g, e a tela avisa.
4. **A pessoa confere antes de salvar.** Pode corrigir o peso, trocar o alimento ou remover. Peso não corrigido fica marcado como estimado (`≈`).
5. **Modelo:** `@cf/google/gemma-4-26b-a4b-it`, no Workers AI. São três estimativas independentes por pedido e fica a do meio.
6. **Privacidade:** o app reduz a foto a 1024 px e a regrava em JPEG, o que descarta a localização. O servidor não guarda nem registra em log a foto ou a descrição.
7. **Navegação:** quatro itens na barra (Hoje, Academia, Corrida, Refeições). Fichas e Progresso viram partes da Academia, trocadas no topo da tela. A Conta vai para o canto superior direito.

## Como o modelo foi escolhido

Pratos pesados em laboratório do conjunto Nutrition5k (Google, CC BY 4.0), comparando o peso e as calorias reais com os estimados.

Primeira rodada, 6 pratos, mesmo prompt:

| Modelo | Erro médio no peso | Neurônios por chamada |
|---|---|---|
| **Gemma 4 26B** | 19% | 69 |
| Llama 4 Scout | 28% | 175 |
| Mistral Small | 37% | 242 |

Os três erravam as calorias em cerca de 30% **para menos**. O prompt passou a pedir a gordura do preparo e a avisar desse viés.

Resultado final do Gemma, com 12 pratos que não participaram do ajuste:

| | Erro médio | Mediana | Tendência |
|---|---|---|---|
| Peso | 14% | 13% | |
| Calorias | 17% | 14% | −1% |

Limites desta medição:
- **São pratos de um refeitório dos EUA**, fotografados de cima. Não há medição com comida brasileira.
- Um prato isolado chegou a errar cerca de 45%.
- Foi feita com o protótipo do prompt. A avaliação do código de produção é `apps/api/scripts/avaliar-refeicao.ts`.
- Nos 12 pratos finais, uma única estimativa teve o mesmo erro médio que três. As três ficam como proteção contra um erro isolado, ao triplo do custo.

## Consequências

- ✅ Pesar continua sendo o caminho exato, e a foto cobre o resto.
- ✅ Um engano da IA é visível e corrigível, porque a tela mostra o alimento da tabela e a faixa de peso.
- ⚠️ Cada estimativa gasta cerca de 230 neurônios: algo como 40 por dia na franquia gratuita, dividida com a IA das fichas e entre todos os usuários.
- ⚠️ A câmera é um módulo nativo: a novidade no Android exige instalar um APK novo.
