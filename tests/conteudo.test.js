import assert from 'node:assert/strict';
import { test } from 'node:test';
import { estudos } from '../src/estudos/conteudo/index.js';

const semRepetir = (lista, nome) => assert.equal(new Set(lista).size, lista.length, `${nome} repetido: ${lista}`);

test('slugs dos estudos são únicos', () => {
    semRepetir(estudos.map((e) => e.slug), 'slug');
});

test('365 dias: um por dia, em ordem e com leitura', () => {
    const { dias } = estudos.find((e) => e.slug === '365-dias-com-jesus-2027');
    assert.equal(dias.length, 365);
    dias.forEach((d, i) => {
        assert.equal(d.dia, i + 1);
        assert.ok(d.leituras.length > 0, `dia ${d.dia} sem leitura`);
    });
});

test('cadernos: ids de seção e campos são únicos', () => {
    for (const e of estudos.filter((e) => e.tipo === 'caderno')) {
        semRepetir(e.secoes.map((s) => s.id), 'id');
        const campos = e.secoes.flatMap((s) => s.blocos).flatMap((b) => {
            if (b.t === 'perguntas') return b.itens.map((q) => q.campo);
            return b.t === 'anotacao' ? [b.campo] : [];
        });
        assert.ok(campos.length > 0 && campos.every(Boolean));
        semRepetir(campos, 'campo');
    }
});
