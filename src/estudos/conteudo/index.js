import planoLeituraBiblia from './plano-leitura-biblia.js';

// Catálogo de estudos da área logada. Para criar um novo estudo, crie um
// arquivo nesta pasta seguindo o formato do plano de leitura e adicione-o aqui.
export const estudos = [planoLeituraBiblia];

export function buscarEstudo(slug) {
    return estudos.find((e) => e.slug === slug);
}

export function totalItens(estudo) {
    return estudo.dias?.length ?? 0;
}
