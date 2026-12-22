import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { buscarComMemoria, limparMemoria } from '../src/estudos/memoria.js';

beforeEach(limparMemoria);

test('a busca adiantada e a da tela usam o mesmo pedido, por até 1 minuto', async (t) => {
    t.mock.timers.enable({ apis: ['Date'] });
    let pedidos = 0;
    const buscar = async () => ++pedidos;
    buscarComMemoria('x', buscar);
    assert.equal(await buscarComMemoria('x', buscar), 1);
    t.mock.timers.tick(60_000);
    assert.equal(await buscarComMemoria('x', buscar), 2);
});

test('falha não fica guardada', async () => {
    await assert.rejects(buscarComMemoria('x', async () => { throw new Error('rede'); }));
    assert.equal(await buscarComMemoria('x', async () => 'ok'), 'ok');
});

test('sair da conta apaga o que foi buscado, mesmo com pedido em andamento', async () => {
    const antiga = buscarComMemoria('x', async () => 'conta A');
    limparMemoria();
    assert.equal(await buscarComMemoria('x', async () => 'conta B'), 'conta B');
    assert.equal(await antiga, 'conta A');
});
