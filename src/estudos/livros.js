// Abreviações do Novo Testamento usadas nos planos → nome por extenso
const LIVROS = {
    Mt: 'Mateus', Mc: 'Marcos', Lc: 'Lucas', Jo: 'João', At: 'Atos', Rm: 'Romanos',
    '1Co': '1 Coríntios', '2Co': '2 Coríntios', Gl: 'Gálatas', Ef: 'Efésios', Fp: 'Filipenses',
    Cl: 'Colossenses', '1Ts': '1 Tessalonicenses', '2Ts': '2 Tessalonicenses', '1Tm': '1 Timóteo',
    '2Tm': '2 Timóteo', Tt: 'Tito', Fm: 'Filemom', Hb: 'Hebreus', Tg: 'Tiago', '1Pe': '1 Pedro',
    '2Pe': '2 Pedro', '1Jo': '1 João', '2Jo': '2 João', '3Jo': '3 João', Jd: 'Judas', Ap: 'Apocalipse',
};

/** "Mt 1:1–25" → "Mateus 1:1–25" (referências que não reconhece ficam como estão) */
export function porExtenso(ref) {
    const [abrev, ...resto] = String(ref).split(' ');
    return LIVROS[abrev] ? [LIVROS[abrev], ...resto].join(' ') : ref;
}
