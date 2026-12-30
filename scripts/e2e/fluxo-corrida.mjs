// E2E da corrida (ADR-0019): registro à mão, GPS simulado, pausa, recuperação, parciais, mapa e painel.
import { aba, capturado, clicar, conferirAbas, page, passo, reabrir, terminar, ver } from './ajudantes.mjs';

let metros = 0;
/** Corre `total` metros para o nordeste, a ~3 m/s no relógio do app. */
const correr = async (total) => {
  for (const fim = metros + total; metros < fim; ) {
    metros += 9;
    await page.evaluate(() => globalThis.adiantar(3000));
    const curva = Math.sin(metros / 150) * 60;
    await page.setGeolocation({ latitude: -23.587 + (metros * 0.8) / 111_195, longitude: -46.657 + (metros * 0.6 + curva * 0.3) / 101_900, accuracy: 5 });
    await new Promise((f) => setTimeout(f, 25));
  }
};
const campo = async (rotulo, valor) => {
  const el = await page.waitForSelector(`input[aria-label="${rotulo}"]`, { visible: true, timeout: 10000 });
  await el.click({ clickCount: 3 });
  await el.type(valor);
};
const textoDaTela = () => page.evaluate(() => document.body.innerText);

await passo('Corrida: registra à mão e valida os campos', async () => {
  await reabrir();
  await aba('Corrida');
  await ver('Nenhuma corrida ainda');
  await clicar('Registrar à mão');
  await campo('Distância em quilômetros', '5,2');
  await clicar('Salvar corrida');
  await ver('Informe o tempo');
  await campo('Tempo', '28:30');
  await ver('5:29');
  await clicar('Salvar corrida');
  await ver('Corrida registrada à mão');
});
await passo('Corrida: grava com GPS e a pausa congela a distância', async () => {
  await reabrir();
  await aba('Corrida');
  await page.setGeolocation({ latitude: -23.587, longitude: -46.657, accuracy: 5 });
  await ver('Distância na semana'); // a aba Hoje também tem "Iniciar corrida": espera a troca terminar
  await clicar('Iniciar corrida');
  await ver('Pronto para correr?');
  // locator: espera o botão ficar habilitado e parado (a tela entra com o botão desabilitado até o banco abrir).
  await page.locator('::-p-xpath(//button[normalize-space()="Iniciar"][not(@aria-disabled="true")] | //*[@role="button"][.//text()="Iniciar"][not(@aria-disabled="true")])').click();
  await ver('GPS com bom sinal');
  await correr(700);
  await ver('Ritmo agora');
  await page.screenshot({ path: process.argv[3] + '/corrida-gravando.png' });
  await clicar('Pausar');
  await ver('Encerrar corrida');
  const antes = /\d,\d\d/.exec(await textoDaTela())?.[0];
  await correr(90);
  const depois = /\d,\d\d/.exec(await textoDaTela())?.[0];
  if (!antes || antes !== depois) throw new Error(`distância mudou na pausa: ${antes} → ${depois}`);
});
await passo('Corrida: fechar o app no meio não perde a gravação', async () => {
  await reabrir();
  await ver('Corrida pausada');
  await clicar('Voltar à corrida');
  await ver('Esta corrida foi interrompida');
  await clicar('Continuar');
  await ver('GPS com bom sinal');
  await correr(500);
  await clicar('Pausar');
  await clicar('Encerrar corrida');
  await ver('Salvar percurso');
  await page.screenshot({ path: process.argv[3] + '/corrida-salvar.png' });
});
await passo('Corrida: salva, mostra parciais e só carrega o mapa quando pedido', async () => {
  await (await page.waitForSelector('::-p-xpath(//button[normalize-space()="Salvar"] | //*[@role="button"][.//text()="Salvar"])', { visible: true })).click();
  await ver('Parciais');
  await ver('Melhores trechos');
  if (capturado.blocosDeMapa) throw new Error('o mapa foi carregado sem a pessoa pedir');
  await page.screenshot({ path: process.argv[3] + '/corrida-detalhe.png', fullPage: true });
  await clicar('Ver no mapa');
  await ver('© colaboradores do OpenStreetMap');
  // Os pedidos saem logo depois de o mapa aparecer: espera até 5 s pelo primeiro.
  for (let i = 0; i < 50 && !capturado.blocosDeMapa; i++) await new Promise((f) => setTimeout(f, 100));
  if (!capturado.blocosDeMapa) throw new Error('o mapa não pediu nenhum bloco');
});
await passo('Corrida: painel soma a semana, define meta e mostra recordes', async () => {
  await reabrir();
  await aba('Corrida');
  await ver('Mais longa');
  await clicar('Definir meta');
  await clicar('Salvar meta');
  await ver('a meta de 15 km');
  await ver('6,4'); // 5,2 à mão + 1,2 com GPS
});
await passo('instala como aplicativo: manifesto em tela cheia e ícones no tamanho declarado', async () => {
  const problemas = await page.evaluate(async () => {
    const m = await (await fetch(document.querySelector('link[rel=manifest]').href)).json();
    const erros = m.display === 'standalone' ? [] : [`display ${m.display}`];
    const apple = document.querySelector('link[rel=apple-touch-icon]');
    for (const i of [...m.icons, { src: apple.href, sizes: apple.sizes.value }]) {
      const img = await createImageBitmap(await (await fetch(i.src)).blob()).catch(() => null);
      if (`${img?.width}x${img?.height}` !== i.sizes) erros.push(`${i.src}: ${img?.width}x${img?.height}`);
    }
    if (!m.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable')) erros.push('sem ícone de 512 com máscara');
    return erros;
  });
  if (problemas.length) throw new Error(problemas.join('; '));
});
await conferirAbas('corrida');
await terminar();
