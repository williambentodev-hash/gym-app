// Sobe o servidor local (imita o Worker: COOP/COEP + SPA) e roda o E2E dos fluxos.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const aqui = (p) => fileURLToPath(new URL(p, import.meta.url));
const porta = 8890;
const saida = aqui('../../.e2e');
mkdirSync(saida, { recursive: true });
const servidor = spawn(process.execPath, [aqui('./servidor-local.mjs'), aqui('../../apps/api/static'), String(porta)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1500));
// Fluxos independentes (navegador e banco próprios): rodam ao mesmo tempo. A saída sai agrupada por fluxo.
const rodar = (arquivo) => new Promise((resolve) => {
  let texto = '';
  const p = spawn(process.execPath, [aqui(arquivo), `http://localhost:${porta}/`, saida]);
  p.stdout.on('data', (d) => (texto += d));
  p.stderr.on('data', (d) => (texto += d));
  p.on('exit', (codigo) => { console.log(`\n${arquivo}\n${texto}`); resolve(codigo ?? 1); });
});
const codigo = Math.max(...(await Promise.all(['./fluxo-principal.mjs', './fluxo-corrida.mjs', './fluxo-refeicao.mjs'].map(rodar))));
servidor.kill();
process.exit(codigo);
