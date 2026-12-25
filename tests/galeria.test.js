import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jpegDoCr2 } from '../src/estudos/cr2.js';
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

/** CR2 mínimo: cabeçalho, três campos (posição do JPEG, rotação e tamanho) e os dados no fim */
function criarCr2(jpeg, orientacao) {
    const dados = new DataView(new ArrayBuffer(16 + 2 + 3 * 12 + 4 + jpeg.length));
    [0x49, 0x49, 42, 0, 16, 0, 0, 0, 0x43, 0x52, 2, 0].forEach((b, i) => dados.setUint8(i, b));
    dados.setUint16(16, 3, true);
    [[0x111, 4, 58], [0x112, 3, orientacao], [0x117, 4, jpeg.length]].forEach(([campo, tipo, valor], i) => {
        dados.setUint16(18 + i * 12, campo, true);
        dados.setUint16(20 + i * 12, tipo, true);
        dados.setUint32(22 + i * 12, 1, true);
        dados.setUint32(26 + i * 12, valor, true);
    });
    new Uint8Array(dados.buffer).set(jpeg, 58);
    return new Blob([dados.buffer]);
}

test('CR2 da Canon: usa o JPEG de dentro e leva a rotação junto', async () => {
    const saida = await jpegDoCr2(criarCr2([0xff, 0xd8, 0xff, 0xdb, 7, 7], 6));
    const bytes = [...new Uint8Array(await saida.arrayBuffer())];
    assert.equal(saida.type, 'image/jpeg');
    assert.deepEqual(bytes.slice(0, 4), [0xff, 0xd8, 0xff, 0xe1]);
    assert.equal(bytes[30], 6);
    assert.equal(4 + bytes[5], 38); // o bloco da rotação termina onde o resto do JPEG começa
    assert.deepEqual(bytes.slice(38), [0xff, 0xdb, 7, 7]);
});

test('arquivo que não é CR2, ou CR2 sem foto dentro, não é convertido', async () => {
    assert.equal(await jpegDoCr2(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xdb])])), null);
    assert.equal(await jpegDoCr2(new Blob([new Uint8Array(100)])), null);
    assert.equal(await jpegDoCr2(criarCr2([1, 2, 3, 4], 1)), null);
});
