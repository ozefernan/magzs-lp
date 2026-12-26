// Regras do diário devocional que não dependem da tela.
import { estudos, totalItens } from './conteudo/index.js';
import { diaLocal } from './mural.js';

// estas chaves e os modos ficam salvos no banco: não renomear
export const PERGUNTAS = {
    hoje: 'O que Deus falou comigo hoje?',
    leitura: 'O que o texto diz?',
    observacao: 'O que Deus está me ensinando?',
    meditacao: 'O que essa verdade confronta em mim?',
    aplicacao: 'O que preciso praticar hoje?',
    livre: 'Escreva do seu jeito',
};
// a página começa com uma pergunta (rapido); "Quero mais perguntas" soma as do método LOMA (guiado).
// "livre" ficou das primeiras versões: só as páginas já escritas assim usam
export const MODOS = {
    rapido: ['hoje'],
    guiado: ['hoje', 'leitura', 'observacao', 'meditacao', 'aplicacao'],
    livre: ['livre'],
};
export const MAX_TRECHO = 600;

const tem = (entrada, chave) => !!entrada.respostas[chave]?.trim();

/** O texto da pergunta; quem responde a um devocional do MAG vê a pergunta dele */
export const perguntaDe = (entrada, chave) => (chave === 'hoje' && entrada.respostas.pergunta) || PERGUNTAS[chave];

/** As perguntas do modo e as de outro modo que já têm resposta, para nada escrito sumir ao trocar */
export const camposDe = (entrada) =>
    Object.keys(PERGUNTAS).filter((chave) => MODOS[entrada.modo].includes(chave) || tem(entrada, chave));

export const respondidas = (entrada) => Object.keys(PERGUNTAS).filter((chave) => tem(entrada, chave));

export const estaVazia = (entrada) => !respondidas(entrada).length && !tem(entrada, 'oracao');

/** O começo do que a pessoa escreveu, para a lista */
export const resumoDe = (entrada) => (entrada.respostas[respondidas(entrada)[0]] ?? entrada.respostas.oracao ?? '').trim();

/** Endereço para escrever sobre um dia do plano */
export const linkDoDia = (slug, dia) => `#/diario/plano/${slug}/${dia}`;

/** O dia do plano de leitura que cai hoje, ou null (antes de começar, depois de acabar ou sem plano) */
export function leituraDeHoje({ diaDeHoje, dataDoDia }) {
    const plano = estudos.find((e) => e.tipo === 'plano-leitura' && e.inicio && totalItens(e) > 0);
    const dia = plano && diaDeHoje(plano);
    // depois do último dia, diaDeHoje continua no último
    return dia && diaLocal(dataDoDia(plano, dia)) === diaLocal() ? { ...plano.dias[dia - 1], href: linkDoDia(plano.slug, dia) } : null;
}

/** O que foi escrito neste mesmo dia em outros anos, do mais recente para o mais antigo: [{ anos, entrada }] */
export function outrosAnos(entradas, agora = new Date()) {
    const hoje = diaLocal(agora);
    return entradas
        .filter((e) => e.dia.slice(5) === hoje.slice(5) && e.dia < hoje)
        .map((entrada) => ({ anos: Number(hoje.slice(0, 4)) - Number(entrada.dia.slice(0, 4)), entrada }))
        .sort((a, b) => a.anos - b.anos);
}

// ---------- Livros da Bíblia ----------

// nome e abreviações, na ordem da Bíblia
const BIBLIA = [
    ['Gênesis', 'gn'], ['Êxodo', 'ex'], ['Levítico', 'lv'], ['Números', 'nm'], ['Deuteronômio', 'dt'], ['Josué', 'js'], ['Juízes', 'jz'], ['Rute', 'rt'],
    ['1 Samuel', '1sm'], ['2 Samuel', '2sm'], ['1 Reis', '1rs'], ['2 Reis', '2rs'], ['1 Crônicas', '1cr'], ['2 Crônicas', '2cr'], ['Esdras', 'ed'],
    ['Neemias', 'ne'], ['Ester', 'et'], ['Jó'], ['Salmos', 'sl', 'salmo'], ['Provérbios', 'pv', 'proverbio'], ['Eclesiastes', 'ec'],
    ['Cânticos', 'ct', 'cantares', 'canticodoscanticos', 'canticosdoscanticos'], ['Isaías', 'is'], ['Jeremias', 'jr'], ['Lamentações', 'lm'], ['Ezequiel', 'ez'], ['Daniel', 'dn'],
    ['Oseias', 'os'], ['Joel', 'jl'], ['Amós', 'am'], ['Obadias', 'ob'], ['Jonas', 'jn'], ['Miqueias', 'mq'], ['Naum', 'na'], ['Habacuque', 'hc'],
    ['Sofonias', 'sf'], ['Ageu', 'ag'], ['Zacarias', 'zc'], ['Malaquias', 'ml'],
    ['Mateus', 'mt'], ['Marcos', 'mc'], ['Lucas', 'lc'], ['João', 'jo'], ['Atos', 'at'], ['Romanos', 'rm'], ['1 Coríntios', '1co'], ['2 Coríntios', '2co'],
    ['Gálatas', 'gl'], ['Efésios', 'ef'], ['Filipenses', 'fp'], ['Colossenses', 'cl'], ['1 Tessalonicenses', '1ts'], ['2 Tessalonicenses', '2ts'],
    ['1 Timóteo', '1tm'], ['2 Timóteo', '2tm'], ['Tito', 'tt'], ['Filemom', 'fm'], ['Hebreus', 'hb'], ['Tiago', 'tg'], ['1 Pedro', '1pe'], ['2 Pedro', '2pe'],
    ['1 João', '1jo'], ['2 João', '2jo'], ['3 João', '3jo'], ['Judas', 'jd'], ['Apocalipse', 'ap'],
];
export const NOMES_DOS_LIVROS = BIBLIA.map(([nome]) => nome);

const simples = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const POR_NOME = new Map(BIBLIA.flatMap(([nome, ...abreviacoes]) => [simples(nome), ...abreviacoes].map((n) => [n, nome])));
// "Jó" e "Jo" ficam iguais sem acento: "Jo" é a abreviação de João, e "Jó" só com o acento
const JO = /^\s*jó(?![a-zà-ú])/i;

/** "1 co 13:4" → "1 Coríntios"; tema ou livro que não reconhece → null */
export function livroDe(passagem) {
    if (JO.test(passagem.normalize('NFC'))) return 'Jó';
    const [, inicio] = passagem.match(/^\s*([1-3]?\s*[^\d:.,;]+)/) ?? [];
    return (inicio && POR_NOME.get(simples(inicio))) ?? null;
}

/** Os livros que aparecem nas entradas, na ordem da Bíblia, com quantas vezes: [[nome, n]] */
export function livrosDe(entradas) {
    const conta = new Map();
    for (const e of entradas) {
        const livro = livroDe(e.passagem);
        if (livro) conta.set(livro, (conta.get(livro) ?? 0) + 1);
    }
    return NOMES_DOS_LIVROS.filter((nome) => conta.has(nome)).map((nome) => [nome, conta.get(nome)]);
}
