// Preparação comum dos E2E: navegador, interceptações e ajudantes. Cada fluxo roda no próprio navegador (perfil limpo).
// Args do fluxo: <url> <pasta para screenshots>
import puppeteer from 'puppeteer-core';

export const url = process.argv[2];
// Navegador local (Chromium/Edge/Chrome). Defina NAVEGADOR para outro caminho.
const edge = process.env.NAVEGADOR ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
// Na CI (Linux) o Chrome roda sem sandbox de usuário.
const browser = await puppeteer.launch({ executablePath: edge, headless: true, defaultViewport: { width: 420, height: 900 }, args: process.env.CI ? ['--no-sandbox'] : [] });
export const page = await browser.newPage();
// LENTIDAO=4 imita uma máquina 4x mais lenta, para achar testes que dependem de sorte.
if (process.env.LENTIDAO) await page.emulateCPUThrottling(Number(process.env.LENTIDAO));
const erros = [];
page.on('pageerror', (e) => erros.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
page.on('dialog', (d) => d.accept()); // confirmações (window.confirm)

// IA (ADR-0015): o E2E NÃO chama o modelo (custo e não determinismo). A rota é interceptada e devolve uma
// proposta fixa; o teste cobre prévia + criação via comandos e confere o que o app ENVIARIA à IA.
export const CAMPOS_PERFIL = new Set(['objetivo', 'diasPorSemana', 'minutosPorTreino', 'nivel', 'local', 'prioridades', 'limitacoes', 'observacoes']);
export const capturado = { perfil: null, blocosDeMapa: 0 };
const PROPOSTA_FIXA = {
  nome: 'Hipertrofia — Superior/Inferior 4x',
  resumo: 'Divisão superior/inferior repetida duas vezes por semana, com compostos primeiro.',
  treinos: [
    { nome: 'Treino A — Superior', foco: 'Peito, costas e ombros', blocos: [
      { itens: [{ exercicioId: 'pectorals/barbell-bench-press', nome: 'Supino reto com barra', modalidade: 'carga_repeticoes', prescricao: { series: 3, repeticoes: { min: 6, max: 10 }, rir: 2, descansoSeg: 150, tecnica: 'normal' } }] },
      { itens: [
        { exercicioId: 'biceps/barbell-curl', nome: 'Rosca direta com barra', modalidade: 'carga_repeticoes', prescricao: { series: 3, repeticoes: { min: 10, max: 15 }, descansoSeg: 60, tecnica: 'normal' } },
        { exercicioId: 'triceps/cable-pushdown', nome: 'Tríceps pulley (barra)', modalidade: 'carga_repeticoes', prescricao: { series: 3, repeticoes: { min: 10, max: 15 }, descansoSeg: 60, tecnica: 'normal' } },
      ] },
    ] },
    { nome: 'Treino B — Inferior', foco: 'Pernas e core', blocos: [
      { itens: [{ exercicioId: 'glutes/barbell-full-squat', nome: 'Agachamento livre com barra', modalidade: 'carga_repeticoes', prescricao: { series: 4, repeticoes: { min: 6, max: 10 }, descansoSeg: 180, tecnica: 'normal' } }] },
      { itens: [{ exercicioId: 'abs/weighted-front-plank', nome: 'Prancha', modalidade: 'tempo', prescricao: { series: 3, duracaoSeg: 45, descansoSeg: 60, tecnica: 'normal' }, observacao: 'Mantenha a lombar neutra.' }] },
    ] },
  ],
  recomendacoes: ['Suba a carga quando fizer o topo da faixa em todas as séries com RIR ≥ 1.'],
  analise: { volumeSemanal: { peito: { series: 6, status: 'abaixo' }, quadriceps: { series: 8, status: 'abaixo' } }, minutosEstimadosPorTreino: [22, 25], avisos: [] },
};
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
// Relógio adiantável: a corrida de 1,2 km é gravada em segundos, com velocidade realista para o app.
await page.evaluateOnNewDocument(() => {
  const real = Date.now.bind(Date);
  let extra = 0;
  Date.now = () => real() + extra;
  globalThis.adiantar = (ms) => { extra += ms; };
});
await browser.defaultBrowserContext().overridePermissions(new URL(url).origin, ['geolocation']);
await page.setRequestInterception(true);
page.on('request', (req) => {
  if (req.url().includes('/api/ia/sugerir-ficha')) {
    capturado.perfil = JSON.parse(req.postData() ?? '{}');
    return req.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(PROPOSTA_FIXA) });
  }
  // Mapa (ADR-0019): nenhum pedido sai para o OpenStreetMap no teste.
  if (req.url().includes('tile.openstreetmap.org')) {
    capturado.blocosDeMapa++;
    return req.respond({ status: 200, contentType: 'image/png', body: PIXEL });
  }
  return req.continue();
});

export const passo = async (nome, fn) => {
  try { await fn(); console.log('✓', nome); }
  catch (e) {
    console.log('✗', nome, '→', String(e).slice(0, 200));
    console.log('  tela:', (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 400));
    console.log('  erros:', erros.slice(0, 5));
    await page.screenshot({ path: process.argv[3] + '/falha-' + (process.argv[1].includes('corrida') ? 'corrida' : 'academia') + '.png' });
    await browser.close(); process.exit(1);
  }
};
// As abas mantêm telas montadas por trás da atual: o mesmo texto pode existir numa tela invisível.
// Por isso os ajudantes procuram, entre TODAS as ocorrências, a primeira realmente visível (checkVisibility).
export const visivel = async (texto, timeout = 15000) => {
  const limite = Date.now() + timeout;
  while (Date.now() < limite) {
    for (const el of await page.$$(`::-p-text(${texto})`)) {
      // Visível E no topo: telas de abas inativas podem estar "visíveis" para o CSS, mas cobertas pela aba atual.
      const noTopo = await el
        .evaluate((e) => {
          if (!e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
          e.scrollIntoView({ block: 'center' });
          const r = e.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return false;
          const topo = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return !!topo && (e.contains(topo) || topo.contains(e));
        })
        .catch(() => false);
      if (noTopo) return el;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`texto visível não encontrado: "${texto}"`);
};
export const clicar = async (texto, timeout = 15000) => {
  for (let i = 0; ; i++) {
    try { await (await visivel(texto, timeout)).click(); return; }
    catch (e) { if (i >= 3 || !/detached|not clickable/i.test(String(e))) throw e; await new Promise((r) => setTimeout(r, 300)); }
  }
};
export const aba = async (nome) => { const el = await page.waitForSelector('a[role=tab][href="/' + nome.toLowerCase() + '"]', { timeout: 10000 }); await el.click(); };
export const ver = (texto, timeout = 15000) => visivel(texto, timeout);

// Todas as abas no celular e no computador, para conferência visual.
export const conferirAbas = (prefixo) => passo('abas cabem na tela no celular e no computador', async () => {
  for (const [nome, viewport] of [['celular', { width: 375, height: 812 }], ['computador', { width: 1280, height: 900 }]]) {
    await page.setViewport(viewport);
    await new Promise((f) => setTimeout(f, 500)); // a navegação troca de lugar (barra inferior ↔ topo)
    for (const a of ['Fichas', 'Corrida', 'Progresso', 'Conta', 'Hoje']) {
      if (a === 'Hoje') await (await page.waitForSelector('a[role=tab][href="/"]', { visible: true })).click();
      else await aba(a);
      await new Promise((f) => setTimeout(f, 400));
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (sobra > 0) throw new Error(`${a} (${nome}) estoura a largura em ${sobra}px`);
      await page.screenshot({ path: `${process.argv[3]}/${prefixo}-${a.toLowerCase()}-${nome}.png` });
    }
  }
});

/** Recarrega do zero. O SQLite da web (OPFS) tem acesso exclusivo: espera as gravações e descarta a página antiga. */
export const reabrir = async () => {
  await page.waitForNetworkIdle({ idleTime: 500, timeout: 10_000 }).catch(() => undefined);
  await page.goto('about:blank');
  await page.goto(url, { waitUntil: 'networkidle0' });
};
export const terminar = async () => {
  await browser.close();
  console.log('erros de página:', erros.length ? erros.slice(0, 5) : 'nenhum');
  if (erros.some((e) => !e.startsWith('console:'))) process.exit(1); // exceção não tratada reprova
};
