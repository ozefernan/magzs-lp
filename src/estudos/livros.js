// Abreviações do Novo Testamento usadas nos planos → nome por extenso e código do livro no site da Bíblia (YouVersion)
const LIVROS = {
    Mt: ['Mateus', 'MAT'], Mc: ['Marcos', 'MRK'], Lc: ['Lucas', 'LUK'], Jo: ['João', 'JHN'], At: ['Atos', 'ACT'], Rm: ['Romanos', 'ROM'],
    '1Co': ['1 Coríntios', '1CO'], '2Co': ['2 Coríntios', '2CO'], Gl: ['Gálatas', 'GAL'], Ef: ['Efésios', 'EPH'], Fp: ['Filipenses', 'PHP'],
    Cl: ['Colossenses', 'COL'], '1Ts': ['1 Tessalonicenses', '1TH'], '2Ts': ['2 Tessalonicenses', '2TH'], '1Tm': ['1 Timóteo', '1TI'],
    '2Tm': ['2 Timóteo', '2TI'], Tt: ['Tito', 'TIT'], Fm: ['Filemom', 'PHM'], Hb: ['Hebreus', 'HEB'], Tg: ['Tiago', 'JAS'], '1Pe': ['1 Pedro', '1PE'],
    '2Pe': ['2 Pedro', '2PE'], '1Jo': ['1 João', '1JN'], '2Jo': ['2 João', '2JN'], '3Jo': ['3 João', '3JN'], Jd: ['Judas', 'JUD'], Ap: ['Apocalipse', 'REV'],
};
const VERSAO = { id: 1608, sigla: 'ARA' }; // Almeida Revista e Atualizada

/** "Mt 1:1–25" → "Mateus 1:1–25" (referências que não reconhece ficam como estão) */
export function porExtenso(ref) {
    const [abrev, ...resto] = String(ref).split(' ');
    return LIVROS[abrev] ? [LIVROS[abrev][0], ...resto].join(' ') : ref;
}

/** "Mt 1:1–25" → endereço da passagem na Bíblia online, ou null se não reconhece a referência */
export function linkDaPassagem(ref) {
    const [, abrev, capitulo, inicio, fim] = String(ref).match(/^(\S+) (\d+):(\d+)(?:[–-](\d+))?$/) ?? [];
    if (!LIVROS[abrev]) return null;
    return `https://www.bible.com/pt/bible/${VERSAO.id}/${LIVROS[abrev][1]}.${capitulo}.${inicio}${fim ? `-${fim}` : ''}.${VERSAO.sigla}`;
}
