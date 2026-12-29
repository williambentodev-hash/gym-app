// E2E da academia: ficha → treino → progresso → IA → persistência. Rodar tudo: pnpm e2e:web
import { aba, CAMPOS_PERFIL, capturado, clicar, conferirAbas, page, passo, reabrir, terminar, url, ver } from './ajudantes.mjs';

await passo('abre o app (Hoje, sem fichas)', async () => { await page.goto(url, { waitUntil: 'networkidle0' }); await ver('Nenhuma ficha ativa', 30000); });
await passo('vai para Fichas', async () => { await clicar('Criar ficha'); await ver('Nome da ficha', 10000).catch(() => page.waitForSelector('input')); });
await passo('cria ficha', async () => {
  await page.type('input', 'Hipertrofia ABC');
  const botoes = await page.$$('::-p-text(Criar ficha)');
  await botoes[botoes.length - 1].click();
  await ver('Treino A');
});
await passo('abre o catálogo e adiciona Supino reto com barra', async () => {
  await clicar('Adicionar exercício');
  await ver('Supino reto com barra', 30000);
  await clicar('Supino reto com barra');
  await ver('3 × 8–12');
});
await passo('adiciona Crucifixo e forma bi-set', async () => {
  await clicar('Adicionar exercício');
  await page.waitForSelector('input[placeholder="Buscar exercício"]', { visible: true, timeout: 15000 });
  await page.type('input[placeholder="Buscar exercício"]', 'crucifixo reto');
  await clicar('Crucifixo reto com halteres');
  await ver('Crucifixo reto com halteres');
  await clicar('⇄ Bi-set com o próximo');
  await ver('Bi-set');
});
await passo('ativa a ficha', async () => { await clicar('Ativar'); await ver('Ficha ativa'); });
await passo('vai para Hoje e começa o treino', async () => {
  await page.goto(url, { waitUntil: 'networkidle0' });
  await ver('Começar treino', 20000);
  await clicar('Começar treino');
  await ver('Registrar série 1', 20000);
});
await passo('registra série no supino e o bi-set leva ao crucifixo sem descanso', async () => {
  await clicar('Registrar série 1');
  await ver('1/3 ⇄ Supino reto com barra');
  await ver('Registrar série 1'); // já está no crucifixo (no supino seria "série 2")
  const texto = await page.evaluate(() => document.body.innerText);
  if (texto.includes('Descanso')) throw new Error('não deveria descansar no meio do bi-set');
});
await passo('registra série no crucifixo: fim da volta dispara descanso', async () => {
  await clicar('Registrar série 1');
  await ver('Descanso');
  await page.screenshot({ path: process.argv[3] + '/execucao.png' });
});
await passo('conclui o treino', async () => {
  await clicar('Concluir');
  await ver('Treino concluído');
  await clicar('Fechar');
  await ver('Começar treino', 20000);
});
await passo('Progresso mostra histórico e volume', async () => {
  await aba('Progresso');
  await ver('Histórico');
  await ver('Peito');
});
await passo('detalhe do treino a partir do histórico', async () => {
  await clicar('· 2 séries'); // texto exclusivo da linha do histórico ("Treino A" também existe na aba Hoje, montada por trás)
  await ver('Duração');
  await ver('Movidos'); // métricas exclusivas da tela de detalhe
  await page.goBack();
});
await passo('evolução do exercício a partir dos recordes', async () => {
  await aba('Progresso');
  await clicar('Supino reto com barra');
  await ver('1RM estimado por treino');
  await page.screenshot({ path: process.argv[3] + '/evolucao.png' });
  await page.goBack();
});
await passo('IA: gera proposta a partir do perfil e mostra prévia com análise', async () => {
  await aba('Fichas');
  await clicar('Montar com IA');
  await clicar('Gerar ficha com IA');
  await ver('Proposta da especialista');
  await ver('Volume semanal estimado');
  await page.screenshot({ path: process.argv[3] + '/ia-proposta.png' });
});
await passo('IA: o pedido leva só parâmetros de treino (nada de nome/e-mail)', async () => {
  const extras = Object.keys(capturado.perfil ?? {}).filter((k) => !CAMPOS_PERFIL.has(k));
  if (!capturado.perfil || extras.length) throw new Error(`campos inesperados enviados à IA: ${extras.join(', ') || '(nenhum pedido)'}`);
});
await passo('IA: "Criar esta ficha" grava pelos comandos e abre o editor', async () => {
  await clicar('Criar esta ficha');
  await ver('Treino A — Superior');
  await ver('Treino B — Inferior');
  await ver('Bi-set');
});
await passo('dados persistem após recarregar', async () => {
  await reabrir();
  await aba('Progresso');
  await ver('Treino A');
});
await conferirAbas('academia');
await terminar();
