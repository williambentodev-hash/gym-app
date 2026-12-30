// Política de privacidade (ADR-0014). Texto curto e honesto, coerente com a arquitetura real.
import { Text, View } from 'react-native';
import { Cartao, Tela } from '../ui/componentes';
import { espaco, tipo } from '../ui/tema';

const SECOES: Array<[string, string]> = [
  ['Quem somos', 'O Forja é um aplicativo pessoal, sem fins comerciais, usado pelo seu criador e por familiares convidados.'],
  ['O que coletamos', 'Da sua conta Google: nome, e-mail e foto (para identificar você). Do uso do app: fichas, treinos, séries, cargas e exercícios personalizados que você registra. Das corridas: distância, tempo, anotações e, se você gravar com GPS e escolher salvar, o percurso no mapa com horário e altitude. Das refeições: alimentos, pesos, calorias e metas. Tecnicamente: um identificador aleatório de cada aparelho e dados da sessão de login (data, navegador/aparelho).'],
  ['O que NÃO coletamos', 'Não guardamos os tokens de acesso da sua conta Google (usamos o Google só para entrar), não acessamos contatos nem microfone, e não há anúncios nem rastreadores.'],
  ['Localização', 'Só é lida enquanto você grava uma corrida e com a sua permissão. No aplicativo Android a gravação continua com a tela apagada, sempre com um aviso visível, e para quando você pausa ou encerra. Ao salvar, você decide se guarda o percurso ou só a distância e o tempo. O percurso mostra por onde você corre, inclusive perto de casa. Se você tocar em "Ver no mapa", as imagens do mapa vêm dos servidores do OpenStreetMap, que ficam sabendo a região exibida (não quem você é no Forja).'],
  ['Câmera e fotos', 'Só são abertas quando você toca em "Tirar foto" ou "Escolher foto" para estimar uma refeição. A foto é reduzida no aparelho, sem a localização nem outros metadados, e serve só para a estimativa: o Forja não a guarda.'],
  ['Para que usamos', 'Exclusivamente para o funcionamento do app: guardar seus treinos, sincronizá-los entre seus aparelhos, calcular sugestões de carga e seu progresso e, quando você pedir, gerar uma proposta de ficha ou estimar uma refeição com IA. Não vendemos seus dados.'],
  ['Inteligência artificial', 'Ao usar "Montar com IA", enviamos ao serviço de IA da Cloudflare (Workers AI, o mesmo provedor que já hospeda o app) apenas os parâmetros de treino que você preencher: objetivo, nível, dias, tempo, local, prioridades e, se você escrever, limitações e observações. Ao usar "Estimar calorias", enviamos ao mesmo serviço apenas a foto do prato, a descrição que você escrever e o tamanho do prato. Evite que apareçam pessoas ou documentos na foto. Não enviamos nome, e-mail nem seu identificador. A IA só propõe: nada é salvo sem a sua confirmação.'],
  ['Onde ficam', 'Primeiro no seu aparelho. Quando você está logado, uma cópia é sincronizada com um armazenamento isolado, só seu, na Cloudflare (provedor de nuvem), possivelmente em servidores fora do Brasil, com proteção em trânsito (HTTPS).'],
  ['Por quanto tempo', 'Enquanto sua conta existir. Uma corrida ou refeição excluída sai do app, mas o registro dela continua no seu histórico interno, incluído na exportação, até você excluir a conta. Ao excluir a conta, apagamos seus treinos, corridas, refeições e dados de login da nuvem e do aparelho em que você fez a exclusão.'],
  ['Seus direitos', 'Em Conta, no canto superior direito, você pode, a qualquer momento: exportar todos os seus dados (arquivo JSON), apagar os dados de um aparelho e excluir sua conta. Esses são os direitos de acesso, portabilidade e eliminação previstos na LGPD (art. 18).'],
  ['Saúde', 'Os registros de treino e de refeições não são aconselhamento médico nem nutricional. As sugestões são regras de treino simples, as calorias por foto são estimativas, e você sempre decide.'],
];

export default function Privacidade() {
  return (
    <Tela sobrelinha="Conta" titulo="Privacidade" subtitulo="Versão de 30/12/2026">
      {SECOES.map(([titulo, texto]) => (
        <Cartao key={titulo}>
          <Text style={tipo.destaque}>{titulo}</Text>
          <Text style={[tipo.apoio, { lineHeight: 22 }]}>{texto}</Text>
        </Cartao>
      ))}
      <View style={{ height: espaco.l }} />
    </Tela>
  );
}
