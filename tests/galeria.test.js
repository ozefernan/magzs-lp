import assert from 'node:assert/strict';
import { test } from 'node:test';
import { caber } from '../src/estudos/imagem.js';
import { enviarTodos, semConserto } from '../src/estudos/fila.js';

test('foto reduzida mantém a proporção e nunca aumenta', () => {
    assert.deepEqual(caber(6000, 4000, 1600), { largura: 1600, altura: 1067 });
    assert.deepEqual(caber(800, 600, 1600), { largura: 800, altura: 600 });
});

test('envio de várias fotos: até 3 juntas, prepara uma por vez e devolve só as falhas', async () => {
    const agora = { preparando: 0, enviando: 0 };
    const maximo = { preparando: 0, enviando: 0 };
    const contar = (fase, ms, faz) => async (...dados) => {
        maximo[fase] = Math.max(maximo[fase], ++agora[fase]);
        await new Promise((r) => setTimeout(r, ms));
        agora[fase]--;
        return faz(...dados);
    };
    let terminadas = 0;
    const enviadas = [];
    const falhas = await enviarTodos([0, 1, 2, 3, 4, 5, 6, 7], {
        preparar: contar('preparando', 1, (n) => { if (n === 2) throw new Error('formato'); return n * 10; }),
        enviar: contar('enviando', 20, (n, pronto) => { if (n === 5) throw new Error('rede'); enviadas.push(pronto); }),
        aoTerminar: () => terminadas++,
    });
    assert.equal(maximo.preparando, 1);
    assert.ok(maximo.enviando > 1 && maximo.enviando <= 3);
    assert.equal(terminadas, 8);
    assert.deepEqual(enviadas.sort((a, b) => a - b), [0, 10, 30, 40, 60, 70]);
    assert.deepEqual(falhas.map((f) => [f.item, f.preparo]), [[2, true], [5, false]]);
    assert.deepEqual(falhas.map(semConserto), [true, false]);
});

test('envio para quando a pessoa sai da conta', async () => {
    let enviadas = 0;
    await enviarTodos([1, 2, 3, 4, 5], { preparar: async () => {}, enviar: async () => { enviadas++; }, continuar: () => enviadas < 2, juntos: 1 });
    assert.equal(enviadas, 2);
});
