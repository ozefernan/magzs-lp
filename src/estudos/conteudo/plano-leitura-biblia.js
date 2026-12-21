/**
 * Plano de Leitura da Bíblia — MAGZS
 *
 * O conteúdo do plano ainda vai ser enviado. Para publicar, basta preencher
 * a lista `dias` abaixo seguindo o formato:
 *
 *   {
 *     dia: 1,                          // número sequencial, começando em 1
 *     leituras: ['Gênesis 1-3'],       // uma ou mais passagens do dia
 *     titulo: 'No princípio',          // opcional
 *     reflexao: 'Texto curto...',      // opcional: pergunta ou devocional
 *   }
 *
 * Enquanto `dias` estiver vazio, a página mostra o plano como "Em breve".
 * Não mude o `slug` depois de publicado: o progresso de cada pessoa fica
 * salvo por slug + número do dia.
 */
export default {
    slug: 'plano-leitura-biblia',
    titulo: 'Plano de Leitura da Bíblia',
    descricao:
        'Leia a Bíblia com a galera do MAG, um dia de cada vez. Marque o que já leu e acompanhe seu progresso.',
    tipo: 'plano-leitura',
    dias: [],
};
