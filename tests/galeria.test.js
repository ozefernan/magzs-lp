import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fotosDaPalavra } from '../src/galeria/comum.js';
import { caber } from '../src/estudos/imagem.js';

test('foto reduzida mantém a proporção e nunca aumenta', () => {
    assert.deepEqual(caber(6000, 4000, 1600), { largura: 1600, altura: 1067 });
    assert.deepEqual(caber(800, 600, 1600), { largura: 800, altura: 600 });
});

test('palavra da página inicial alterna as fotos dos eventos', () => {
    assert.deepEqual(fotosDaPalavra([{ previas: ['a', 'b', 'c'] }, { previas: ['x'] }]), ['a', 'x', 'b', 'c']);
    assert.deepEqual(fotosDaPalavra([{ capa: 'a' }, { capa: 'b' }]), ['a', 'b']);
});
