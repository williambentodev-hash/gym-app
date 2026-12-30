// E2E das refeições (ADR-0021): busca com peso, foto pela IA (rota interceptada), correção, repetição, meta e exclusão.
import { fileURLToPath } from 'node:url';
import { aba, campo, capturado, clicar, conferirAbas, page, passo, reabrir, terminar, textoDaTela, ver } from './ajudantes.mjs';

const foto = new URL('../../apps/app/assets/icon.png', import.meta.url);

await passo('Refeições: busca o alimento sem acento e calcula pelo peso', async () => {
  await reabrir();
  await aba('Refeicoes');
  await ver('Nenhuma refeição neste dia');
  await clicar('Registrar');
  await campo('Buscar alimento', 'feijao carioca');
  await clicar('Feijão, carioca, cozido');
  await clicar('Salvar refeição');
  await ver('Informe o peso de');
  await campo('Gramas de Feijão, carioca, cozido', '200');
  await ver('152 kcal');
  await clicar('Almoço');
  await clicar('Salvar refeição');
  await ver('Refeições de hoje');
  await ver('152 kcal');
});
await passo('Refeições: a foto vai reduzida e a IA preenche alimentos e pesos', async () => {
  await clicar('Estimar por foto');
  await ver('Não pesou? A IA estima');
  const [escolha] = await Promise.all([page.waitForFileChooser(), clicar('Escolher foto')]);
  await escolha.accept([fileURLToPath(foto)]);
  await ver('Tamanho do prato');
  await clicar('Raso comum');
  await campo('Descrição do prato', 'sem óleo', 'textarea');
  await clicar('Estimar calorias');
  await ver('peso provável entre 120 e 200 g');
  await page.screenshot({ path: process.argv[3] + '/refeicao-estimada.png', fullPage: true });
  const p = capturado.refeicao;
  if (Object.keys(p).sort().join() !== 'descricao,imagem,pratoCm' || p.pratoCm !== 26) throw new Error('campos enviados: ' + Object.keys(p));
  const jpeg = Buffer.from(p.imagem, 'base64');
  if (jpeg.readUInt16BE(0) !== 0xffd8) throw new Error('a foto não foi regravada em JPEG');
});
await passo('Refeições: corrige o peso, troca o alimento e salva como estimativa', async () => {
  await campo('Gramas de Arroz branco', '100');
  await ver('288 kcal'); // 100 g de arroz + 40 g de farofa
  await page.evaluate(() => [...document.querySelectorAll('[role=button]')].filter((e) => e.textContent === 'Trocar' && e.checkVisibility()).at(-1).click());
  await ver('Cancelar troca');
  await campo('Buscar alimento', 'ovo cozido');
  await clicar('Ovo, de galinha, inteiro, cozido');
  await page.waitForSelector('input[aria-label="Gramas de Ovo, de galinha, inteiro, cozido"]', { visible: true, timeout: 5000 });
  await clicar('Salvar refeição');
  await ver('Refeições de hoje');
  await ver('≈ 186 kcal');
});
await passo('Refeições: valores do rótulo, com conferência', async () => {
  await clicar('Registrar');
  await clicar('Usar os valores do rótulo');
  await campo('Nome do alimento', 'Barra de cereal');
  await campo('Calorias (kcal)', '9999');
  await clicar('Adicionar alimento');
  await ver('Informe as calorias em 100 g');
  await campo('Calorias (kcal)', '400');
  await clicar('Adicionar alimento');
  await campo('Gramas de Barra de cereal', '25');
  await ver('100 kcal');
  await clicar('Salvar refeição');
  await ver('Barra de cereal');
});
await passo('Refeições: meta, repetir, excluir e dados mantidos ao reabrir', async () => {
  await clicar('Definir meta');
  await clicar('Salvar meta');
  await ver('da meta de 2.000 kcal');
  await reabrir();
  await ver('de 2.000 kcal'); // cartão da aba Hoje
  await aba('Refeicoes');
  await clicar('Feijão, carioca, cozido');
  await clicar('Repetir hoje');
  await ver('Nova refeição');
  await clicar('Salvar refeição');
  await ver('Refeições de hoje');
  const contar = async () => ((await textoDaTela()).match(/152 kcal/g) ?? []).length;
  if ((await contar()) !== 2) throw new Error('a repetição não apareceu: ' + (await contar()));
  await clicar('Feijão, carioca, cozido');
  await clicar('Excluir');
  await ver('Refeições de hoje');
  if ((await contar()) !== 1) throw new Error('a exclusão não valeu: ' + (await contar()));
});
await conferirAbas('refeicao');
await terminar();
