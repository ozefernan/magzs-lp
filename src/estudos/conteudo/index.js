import diasComJesus2027 from './365-dias-com-jesus-2027.js';
import somDoChamado2026 from './som-do-chamado-2026.js';

// Catálogo de estudos da área logada. Para criar um novo estudo, crie um
// arquivo nesta pasta seguindo o formato de um dos existentes e adicione-o aqui.
// Tipos: 'plano-leitura' (dias) e 'caderno' (seções de uma ministração/evento).
export const estudos = [diasComJesus2027, somDoChamado2026];

export function buscarEstudo(slug) {
    return estudos.find((e) => e.slug === slug);
}

/** Itens que contam no progresso: dias do plano ou seções marcáveis do caderno */
export function totalItens(estudo) {
    if (estudo.secoes) return estudo.secoes.filter((s) => s.marcar).length;
    return estudo.dias?.length ?? 0;
}
