// Gera packages/domain/src/nutricao/tabela.ts: TACO (NEPA/UNICAMP) + complemento da USDA para o que a TACO não tem.
// Uso: node scripts/alimentos/gerar.ts
import { writeFileSync } from 'node:fs';

/** TACO 4ª ed. em JSON, fixada num commit. A UNICAMP permite a reprodução citando a fonte. */
const TACO = 'https://raw.githubusercontent.com/IgorFZ/taco-br/135d9e5dae749ffd6ced72f377826a1ba5a9cbe0/data/taco4.json';

/** USDA FoodData Central (domínio público): [fdcId, nome, kcal, proteína, carboidrato, gordura] por 100 g. */
const USDA: Array<[number, string, number, number, number, number]> = [
  [2707486, "Amêndoa, crua", 626, 21.4, 20, 51.1],
  [2708952, "Arroz frito com legumes e ovo", 174, 3.8, 32.5, 3.2],
  [2708402, "Arroz, branco, cozido, sem óleo", 129, 2.7, 28, 0.3],
  [168322, "Bacon, frito", 468, 33.9, 1.7, 35.1],
  [2708537, "Burrito de carne, feijão e queijo", 219, 11.1, 23.9, 8.5],
  [2707056, "Cachorro-quente, no pão", 296, 10.8, 23.7, 17.4],
  [2707909, "Cookie com gotas de chocolate", 492, 5.1, 65.4, 24.7],
  [173418, "Cream cheese", 350, 6.2, 5.5, 34.4],
  [2707678, "Croissant", 406, 8.2, 45.8, 21],
  [2707436, "Edamame, cozido", 140, 11.5, 8.6, 7.6],
  [171646, "Granola", 489, 13.7, 53.9, 24.3],
  [2707414, "Grão-de-bico, cozido, com gordura", 211, 8.2, 25.5, 8.9],
  [2706888, "Hambúrguer com queijo, no pão", 296, 17.9, 18.7, 16.2],
  [2707402, "Homus", 243, 7.3, 14.9, 17.1],
  [2705424, "Iogurte grego, desnatado, natural", 59, 10.3, 3.6, 0.4],
  [2705422, "Iogurte grego, integral, natural", 94, 8.8, 4.8, 4.4],
  [2708750, "Lasanha de carne, com molho", 139, 7.5, 16.2, 5],
  [171269, "Leite, desnatado", 34, 3.4, 5, 0.1],
  [171265, "Leite, integral", 61, 3.1, 4.8, 3.2],
  [171267, "Leite, semidesnatado", 50, 3.3, 4.8, 2],
  [2708831, "Macarrão, com molho de tomate, caseiro", 106, 3.7, 19.9, 1.2],
  [2708825, "Macarrão, com molho de tomate, queijo e carne", 147, 7.6, 13.3, 7.1],
  [2708357, "Macarrão, cozido, sem molho", 157, 5.8, 30.7, 0.9],
  [2708358, "Macarrão, integral, cozido, sem molho", 148, 6, 29.9, 1.7],
  [2708383, "Mingau de aveia com leite", 116, 5.6, 16.2, 3.2],
  [171711, "Mirtilo, cru", 57, 0.7, 14.5, 0.3],
  [2705801, "Misto ou queijo quente", 343, 11, 28.1, 20.8],
  [2706470, "Molho bolonhesa", 90, 5.9, 6.5, 4.4],
  [2709745, "Molho de tomate, para massa", 51, 1.4, 8.1, 1.5],
  [2706092, "Nuggets de frango", 307, 15.9, 14.9, 20.4],
  [2707211, "Omelete com queijo", 176, 13.3, 1.6, 12.9],
  [2707200, "Ovos mexidos ou omelete, com óleo", 192, 11.6, 0.9, 15.8],
  [2708304, "Panqueca", 282, 7.4, 35.3, 12.1],
  [172470, "Pasta de amendoim", 598, 22.2, 22.3, 51.4],
  [2708664, "Pizza com carne e legumes", 248, 11.5, 28.4, 9.8],
  [2708640, "Pizza de calabresa ou pepperoni", 282, 11.7, 32, 11.9],
  [2708616, "Pizza de queijo", 266, 11.4, 33.3, 9.7],
  [2708400, "Quinoa, cozida, sem gordura", 120, 4.4, 21.2, 1.9],
  [2709591, "Salada caesar, sem molho", 77, 4, 7.5, 3.4],
  [2705630, "Sorvete, baunilha", 207, 3.5, 23.6, 11],
  [2708963, "Sushi, rolo de salmão", 103, 6.9, 15.3, 1.3],
  [2708959, "Sushi, variado", 94, 2.9, 18.4, 0.7],
  [172476, "Tofu", 76, 8.1, 1.9, 4.8],
  [173242, "Tortilha ou wrap de trigo, sem recheio", 325, 8.7, 55.6, 7.1],
  [2705513, "Vitamina de frutas com leite", 66, 2.3, 12, 1.1],
  [173180, "Whey protein, pó", 352, 78.1, 6.2, 1.6],
];

/** Itens que ninguém come sozinhos ou que não têm calorias na fonte. */
const FORA = /fermento|^Sal,|café, pó|tempero a base de sal/i;

type Taco = { alimentos: Array<{ id: number; descricao: string; grupo: string; composicao_centesimal: Record<'energia_kcal' | 'proteina_g' | 'carboidrato_g' | 'lipideos_g', number | null> }> };
const taco = (await (await fetch(TACO)).json()) as Taco;
const n = (x: number | null) => Math.max(0, Math.round((x ?? 0) * 10) / 10); // vazio = traço ou não se aplica

const itens = [
  ...taco.alimentos
    .filter((a) => a.composicao_centesimal.energia_kcal !== null && !FORA.test(a.descricao))
    .map((a) => {
      const c = a.composicao_centesimal;
      return [`taco:${a.id}`, a.descricao.replace(/\s+/g, ' ').replace(/\/\d+ ?minutos/, '').trim(), Math.round(c.energia_kcal!), n(c.proteina_g), n(c.carboidrato_g), n(c.lipideos_g)] as const;
    }),
  ...USDA.map(([id, nome, ...v]) => [`usda:${id}`, nome, Math.round(v[0]), v[1], v[2], v[3]] as const),
].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));

writeFileSync(
  new URL('../../packages/domain/src/nutricao/tabela.ts', import.meta.url),
  `// GERADO por scripts/alimentos/gerar.ts. Não edite à mão.
// Fontes: TACO 4ª ed. (NEPA/UNICAMP, 2011) e USDA FoodData Central. Valores por 100 g:
// [id, nome, kcal, proteína g, carboidrato g, gordura g]
export const TABELA_BRUTA: ReadonlyArray<readonly [string, string, number, number, number, number]> = [
${itens.map((i) => `  ${JSON.stringify(i)},`).join('\n')}
];
`,
);
console.log(`${itens.length} alimentos`);
