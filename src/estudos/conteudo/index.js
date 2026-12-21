import diasComJesus2027 from './365-dias-com-jesus-2027.js';

// Catálogo de estudos da área logada. Para criar um novo estudo, crie um
// arquivo nesta pasta seguindo o formato do plano de leitura e adicione-o aqui.
export const estudos = [diasComJesus2027];

export function buscarEstudo(slug) {
    return estudos.find((e) => e.slug === slug);
}

export function totalItens(estudo) {
    return estudo.dias?.length ?? 0;
}
