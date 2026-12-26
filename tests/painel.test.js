import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diasDeGcem, voltouDasFerias } from '../src/encontro.js';
import { chaveDe, encontrosDe, motivoDoOi, precisamDeOi } from '../src/estudos/painel.js';

const D = ['2027-02-13', '2027-02-27', '2027-03-13'];
// "1" veio, "0" faltou, "-" sem registro, um por encontro
const linhas = (quadro) => Object.entries(quadro).flatMap(([pessoa, marcas]) =>
    [...marcas].flatMap((m, i) => (m === '-' ? [] : [{ dia: D[i], pessoa, veio: m === '1' }])));
const pessoa = (user_id) => ({ user_id, nome: user_id, conta: 'completa' });

test('dias de GCEM: 2º e 4º sábado desde a volta, contando hoje e no horário de São Paulo', () => {
    assert.deepEqual(diasDeGcem(4, new Date('2027-03-13T12:00:00Z'), '2027-02-06'), D);
    assert.deepEqual(diasDeGcem(2, new Date('2027-03-28T01:00:00Z'), '2027-02-06'), ['2027-03-13', '2027-03-27']);
    assert.deepEqual(diasDeGcem(4, new Date('2027-02-13T02:00:00Z'), '2027-02-06'), []);
    assert.deepEqual(diasDeGcem(4, new Date('2027-03-13T12:00:00Z'), ''), []);
    assert.equal(voltouDasFerias(new Date('2027-02-06T02:59:00Z'), '2027-02-06'), false);
    assert.equal(voltouDasFerias(new Date('2027-02-06T03:00:00Z'), '2027-02-06'), true);
});

test('motivo do oi: duas faltas seguidas no fim ou primeira vez', () => {
    const encontros = encontrosDe(linhas({ sempre: '111', sumiu: '100', faltou1: '110', voltou: '001', nova: '--1', novaFaltou: '--0', nunca: '000', saiu: '00-' }));
    const motivo = (chave) => motivoDoOi(chave, encontros);
    assert.match(motivo('sumiu'), /últimos 2 encontros/);
    assert.match(motivo('nunca'), /últimos 3 encontros/);
    assert.match(motivo('nova'), /primeira vez/);
    for (const chave of ['sempre', 'faltou1', 'voltou', 'novaFaltou', 'saiu', 'desconhecida']) assert.equal(motivo(chave), '', chave);
    // no primeiro encontro marcado, ninguém é novo
    assert.equal(motivoDoOi('a', encontrosDe(linhas({ a: '1' }))), '');
});

test('quem já recebeu um oi só volta depois de outro encontro', () => {
    const encontros = encontrosDe(linhas({ a: '100', b: '111' }));
    const nomes = (dia, tipo = 'oi') => precisamDeOi([pessoa('a'), pessoa('b')], encontros, dia ? [{ pessoa: 'a', tipo, dia }] : []).map((x) => x.pessoa.nome);
    assert.deepEqual(nomes(), ['a']);
    assert.deepEqual(nomes('2027-03-13'), []);
    assert.deepEqual(nomes('2027-02-28'), ['a']);
    assert.deepEqual(nomes('2027-03-13', 'convite'), ['a']);
    assert.deepEqual(precisamDeOi([pessoa('a')], [], []), []);
});

test('a chave da pessoa é a conta só depois do cadastro completo, como no banco', () => {
    assert.equal(chaveDe({ conta: 'completa', user_id: 'u1', pre: { id: 'p1' } }), 'u1');
    assert.equal(chaveDe({ conta: 'criada', user_id: 'u1', pre: { id: 'p1' } }), 'p1');
});
