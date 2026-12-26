// Navegação do MAG Hub: as partes ficam sempre à vista, no topo no computador e
// numa barra embaixo no celular. As duas <nav> estão no estudos/index.html.
import { abasLiberadas } from './admin.js';

const LIDERANCA = ['lideranca', 'gcem', 'admin', 'feedbacks', 'fotos', 'avisos', 'revisar', 'acessos'];
const DEVOCIONAL = ['devocionais', 'devocional', 'diario', 'escrever-devocional'];

export const SECOES = {
    inicio: { nome: 'Início', href: '#/', icone: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>' },
    mural: { nome: 'Mural', href: '#/mural', icone: '<path d="M3 10v4a1 1 0 0 0 1 1h3l9 5V4L7 9H4a1 1 0 0 0-1 1zM19.500 9a4 4 0 0 1 0 6"/>' },
    estudos: { nome: 'Estudos', href: '#/estudos', icone: '<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>' },
    devocionais: { nome: 'Devocional', href: '#/devocionais', icone: '<path d="M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.500A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z"/>' },
    lideranca: { nome: 'Liderança', icone: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M22 21c0-3-1.500-5-4-5.700"/>' },
};
const ORDEM = [...Object.keys(SECOES), 'conta'];

/** Parte do Hub a que a tela pertence: um plano ou caderno faz parte de Estudos */
export function secaoDa(slug) {
    if (!slug) return 'inicio';
    const [parte] = slug.split('/'); // "diario/novo" fica na mesma parte que "diario"
    if (slug === 'mural') return 'mural';
    if (slug === 'perfil') return 'conta';
    if (DEVOCIONAL.includes(parte)) return 'devocionais';
    return LIDERANCA.includes(slug) ? 'lideranca' : 'estudos';
}

/** Posição da tela, da esquerda para a direita na barra e da lista para o detalhe: diz o lado da transição */
export function ordemDaTela(slug) {
    const secao = secaoDa(slug);
    return ORDEM.indexOf(secao) * 2 + (slug && slug !== 'perfil' && slug !== secao ? 1 : 0);
}

const barras = () => document.querySelectorAll('.h-nav');

/** avisoNovo: mostra o ponto no Mural */
export function atualizarNavegacao(slug, acesso, avisoNovo = false) {
    const atual = secaoDa(slug);
    // com uma permissão só, a barra abre direto a primeira tela dela
    const liberadas = abasLiberadas(acesso);
    const lideranca = new Set(liberadas.map(([, , permissao]) => permissao)).size > 1 ? '#/lideranca' : liberadas[0]?.[0];
    const links = Object.entries(SECOES)
        .map(([id, s]) => [id, s, s.href ?? lideranca])
        .filter(([, , href]) => href)
        .map(([id, { nome, icone }, href]) => `
            <a href="${href}" ${id === atual ? `aria-current="${href === `#/${slug}` ? 'page' : 'true'}"><i aria-hidden="true"></i` : ''}>
                <span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icone}</svg>${nome}${id === 'mural' && avisoNovo ? '<b class="h-ponto"><span class="e-so-leitor">, tem aviso novo</span></b>' : ''}</span>
            </a>`)
        .join('');
    barras().forEach((nav) => { nav.innerHTML = links; });
}

/** Fora da conta não há para onde ir */
export const apagarNavegacao = () => barras().forEach((nav) => nav.replaceChildren());

export const voltarPara = (secao = 'inicio') =>
    `<a class="e-voltar" href="${SECOES[secao].href}"><i aria-hidden="true">←</i>Voltar para ${secao === 'inicio' ? 'o Início' : SECOES[secao].nome}</a>`;
