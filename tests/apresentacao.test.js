import test from 'node:test';
import assert from 'node:assert/strict';
import { passosDe } from '../src/estudos/apresentacao.js';
import { SEM_ACESSO } from '../src/estudos/acesso.js';

const secoes = (acesso) => passosDe(acesso).map(([secao]) => secao);

test('quem não lidera não vê a parte da liderança na apresentação', () => {
    assert.deepEqual(secoes(SEM_ACESSO), ['inicio', 'estudos', 'devocionais']);
});

test('quem tem alguma tela da liderança vê as quatro partes', () => {
    assert.equal(secoes({ papel: 'master', permissoes: [], gcem: null }).at(-1), 'lideranca');
});
