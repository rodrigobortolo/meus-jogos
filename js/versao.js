// Versão do site. Ao publicar uma versão nova:
//  1. aumente o número e a data aqui e escreva as novidades (a mais nova primeiro);
//  2. troque o ?v=... no fim do index.html pelo mesmo número (assim o navegador baixa os arquivos novos).
window.VERSAO = {
  numero: '1.6',
  data: '22/12/2026',
  novidades: [
    ['1.6', 'O app agora se chama Meus Jogos (endereço novo: meus-jogos) e não apaga mais a cópia sem internet dos outros apps'],
    ['1.5', 'Times: além do São Paulo, dá para criar Santos, Cruzeiro e outros, cada um com os próprios jogos e as cores do time; tela de abertura com e-mail e senha (a mesma da Minha Estante) e PIN de 4 números; botão Sair e versão no cabeçalho; os jogos deixam de ser públicos (rode supabase/fechar.sql uma vez)'],
    ['1.4', 'Aba Conferência (cada temporada comparada com a RSSSF), observações nos jogos, tempo dos gols, batedores dos pênaltis, escudo enviado pelo site, 50 quadradinhos por fileira, Total com todas as temporadas e importação que substitui as temporadas do arquivo'],
    ['1.3', 'Botão Total (todas as temporadas), meses que recolhem com um clique e quadradinhos com altura fixa'],
    ['1.2', 'App para celular (botão Instalar app, abre sem internet) e décadas numa linha com os anos embaixo'],
    ['1.1', 'Aba Estatísticas, Arrumar dados, exportar e importar JSON, versão do site'],
    ['1.0', 'Lista de jogos com escudos, nuvem (Supabase), inserir/editar/apagar, Excel, artilheiros e técnicos']
  ]
};
