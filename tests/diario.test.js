import assert from 'node:assert/strict';
import { test } from 'node:test';
import { camposDe, estaVazia, livroDe, livrosDe, outrosAnos, perguntaDe, respondidas, resumoDe } from '../src/estudos/diario-dados.js';
import { porExtenso } from '../src/estudos/livros.js';
import { minhasPublicacoes } from '../src/estudos/partilha.js';

const entrada = (dados) => ({ dia: '2027-02-10', modo: 'rapido', passagem: '', respostas: {}, ...dados });

test('diário: reconhece o livro escrito por extenso ou abreviado', () => {
    const casos = {
        'Salmos 23': 'Salmos', 'salmo 23:1': 'Salmos', 'Sl 23': 'Salmos', '1 co 13:4': '1 Coríntios', '1Coríntios 13': '1 Coríntios',
        'João 3:16': 'João', 'Jo 3': 'João', '1 João 4': '1 João', 'Jó 1': 'Jó', 'jó': 'Jó', 'Genesis 1': 'Gênesis',
        'Amor ao próximo': null, '': null, '23': null,
    };
    for (const [passagem, livro] of Object.entries(casos)) assert.equal(livroDe(passagem), livro, passagem);
    assert.equal(livroDe(porExtenso('2Tm 1:1–18')), '2 Timóteo');
});

test('diário: os livros do filtro seguem a ordem da Bíblia', () => {
    const lista = ['João 3', 'Gênesis 1', 'Fé', 'João 4'].map((passagem) => entrada({ passagem }));
    assert.deepEqual(livrosDe(lista), [['Gênesis', 1], ['João', 2]]);
});

test('diário: trocar de modo não esconde o que já foi escrito', () => {
    const e = entrada({ respostas: { hoje: 'Deus é bom' } });
    e.modo = 'guiado';
    assert.deepEqual(camposDe(e), ['hoje', 'leitura', 'observacao', 'meditacao', 'aplicacao']);
    assert.deepEqual(respondidas(e), ['hoje']);
    assert.equal(resumoDe(e), 'Deus é bom');
});

test('diário: página só com a pergunta do devocional ainda está vazia', () => {
    const e = entrada({ respostas: { pergunta: 'E você?', hoje: '  ' } });
    assert.ok(estaVazia(e));
    assert.equal(perguntaDe(e, 'hoje'), 'E você?');
    assert.ok(!estaVazia(entrada({ respostas: { oracao: 'Senhor' } })));
});

test('diário: lembra o que foi escrito neste dia em outros anos', () => {
    const lista = ['2028-02-10', '2027-02-10', '2026-02-10', '2027-02-11'].map((dia) => entrada({ dia }));
    assert.deepEqual(outrosAnos(lista, new Date(2028, 1, 10)).map((l) => [l.anos, l.entrada.dia]), [[1, '2027-02-10'], [2, '2026-02-10']]);
});

test('compartilhar: a pessoa vê a situação e o recado, e só edita o que não está no ar', () => {
    const esc = (s) => String(s ?? '').replaceAll('<', '&lt;');
    const base = { id: 'x', titulo: '', texto: '<b>oi', recado: '', amens: 0 };
    const html = (p) => minhasPublicacoes([{ ...base, ...p }], esc, '2027-02-10');
    assert.match(html({ status: 'pendente' }), /Esperando a liderança[\s\S]*&lt;b>oi[\s\S]*data-corrigir/);
    assert.match(html({ status: 'recusado', recado: 'Tire o nome' }), /Tire o nome/);
    assert.match(html({ status: 'aprovado', no_ar: '2027-02-12' }), /Entra no ar em 12\/02/);
    assert.doesNotMatch(html({ status: 'aprovado', no_ar: '2027-02-10', amens: 3 }), /data-corrigir/);
});
