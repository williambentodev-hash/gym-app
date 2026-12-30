// Avaliação da estimativa de refeições (ADR-0021): fotos de pratos PESADOS × o que a IA diz.
// Roda o MESMO código de produção; só troca o binding `env.AI` pela API REST da Cloudflare (~230 neurônios por prato).
// Fotos: Nutrition5k (Google, CC BY 4.0). A pasta precisa de amostra.json ([{id, massa, kcal}]) e img/<id>.jpg.
//
// Uso (na pasta apps/api):
//   $env:CF_TOKEN = (npx wrangler auth token); $env:CF_ACCOUNT = "<account id>"; npx tsx scripts/avaliar-refeicao.ts <pasta> [inicio] [quantos]
import { readFileSync } from 'node:fs';
import { estimarRefeicao, kcalDa } from '../src/ia/refeicao';

const { CF_TOKEN, CF_ACCOUNT } = process.env;
if (!CF_TOKEN || !CF_ACCOUNT) throw new Error('defina CF_TOKEN e CF_ACCOUNT');
const [pasta, inicio = '0', quantos = '12'] = process.argv.slice(2);

const ai = {
  async run(modelo: string, entrada: unknown) {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/ai/run/${modelo}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CF_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(entrada),
      signal: AbortSignal.timeout(90_000),
    });
    const j = (await r.json()) as { success: boolean; result?: unknown; errors?: unknown };
    if (!j.success) throw new Error(JSON.stringify(j.errors));
    return j.result;
  },
} as unknown as Ai;

const pratos = (JSON.parse(readFileSync(`${pasta}/amostra.json`, 'utf8')) as Array<{ id: string; massa: number; kcal: number }>).slice(+inicio, +inicio + +quantos);
const fila = [...pratos];
const erros: Array<{ massa: number; kcal: number }> = [];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let p = fila.shift(); p; p = fila.shift()) {
    try {
      const e = await estimarRefeicao(ai, { imagem: readFileSync(`${pasta}/img/${p.id}.jpg`).toString('base64') });
      const massa = e.itens.reduce((s, i) => s + i.gramas, 0);
      erros.push({ massa: massa / p.massa - 1, kcal: kcalDa(e) / p.kcal - 1 });
      console.log(`${p.id.slice(-5)} real ${Math.round(p.massa)} g ${Math.round(p.kcal)} kcal | IA ${massa} g ${Math.round(kcalDa(e))} kcal | ${e.itens.map((i) => `${i.nome} ${i.gramas} g${i.alimentoId ? '' : ' (sem tabela)'}`).join('; ')}`);
    } catch (e) {
      console.log(`${p.id.slice(-5)} FALHOU ${String(e).slice(0, 200)}`);
    }
  }
}));
const media = (l: number[]) => `${Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 100)}%`;
console.log(`\n${erros.length}/${pratos.length} pratos · erro médio: peso ${media(erros.map((e) => Math.abs(e.massa)))}, calorias ${media(erros.map((e) => Math.abs(e.kcal)))} · tendência nas calorias ${media(erros.map((e) => e.kcal))}`);
