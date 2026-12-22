import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { JSDOM } from 'jsdom';
import { cardCaderno, telaCaderno } from '../src/estudos/caderno.js';

const estudo = {
    slug: 'teste', titulo: 'Teste', subtitulo: '', lema: 'A • B', aviso: '', ficha: [],
    secoes: [{ id: 's1', num: '1', nome: 'Um', tema: '', marcar: true, blocos: [{ t: 'anotacao', campo: 'nota', rotulo: 'Nota' }] }],
};

let janela, app, banco, ctx;
const campo = () => app.querySelector('textarea');
const espera = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
    janela = new JSDOM('<div id="app"></div>').window;
    globalThis.document = janela.document;
    globalThis.CSS = { escape: (s) => s };
    app = janela.document.getElementById('app');
    banco = { nota: 'anotação antiga' };
    ctx = {
        app,
        estado: { usuario: { id: 'eu' }, anotacoes: {} },
        esc: String,
        voltar: () => '',
        concluidos: () => new Set(),
        alternar: (_e, _id, _v, redesenhar) => redesenhar(),
        alertaErro() {},
        api: {
            carregarAnotacoes: async (userId, slug) => (userId === 'eu' && slug === 'teste' ? { ...banco } : {}),
            salvarAnotacao: async (_slug, nome, texto) => { banco[nome] = texto; },
        },
    };
});

test('se as anotações não carregam, o campo bloqueia e dá para tentar de novo', async (t) => {
    t.mock.method(console, 'error', () => {});
    const carregar = ctx.api.carregarAnotacoes;
    ctx.api.carregarAnotacoes = async () => { throw new Error('rede'); };
    await telaCaderno(estudo, ctx);
    assert.equal(campo().disabled, true);
    app.querySelector('[data-lida]').click(); // redesenhar não pode liberar o campo
    assert.equal(campo().disabled, true);

    ctx.api.carregarAnotacoes = carregar;
    app.querySelector('.c-recarregar').click();
    await espera();
    assert.equal(campo().disabled, false);
    assert.equal(campo().value, 'anotação antiga');
    assert.equal(app.querySelector('.c-recarregar'), null);
});

test('o campo só libera depois que as anotações chegam, e então salva', async () => {
    const tela = telaCaderno(estudo, ctx);
    assert.equal(campo().disabled, true);
    await tela;
    assert.equal(campo().value, 'anotação antiga');
    campo().value = 'nova';
    campo().dispatchEvent(new janela.Event('input'));
    campo().dispatchEvent(new janela.Event('blur'));
    await espera();
    assert.equal(banco.nota, 'nova');
});

test('anotações que chegam depois de sair da conta são descartadas', async () => {
    const tela = telaCaderno(estudo, ctx);
    ctx.estado.anotacoes = {};
    await tela;
    assert.deepEqual(ctx.estado.anotacoes, {});
});

test('os parabéns aparecem só quando todas as ministrações foram lidas', async () => {
    await telaCaderno(estudo, ctx);
    assert.equal(app.querySelector('#fimCaderno'), null);
    ctx.concluidos = () => new Set(['s1']);
    assert.match(cardCaderno(estudo, ctx), /Rever caderno/);
    await telaCaderno(estudo, ctx);
    assert.ok(app.querySelector('#fimCaderno'));
});

test('anotação que não salvou: o "tentar de novo" envia o texto mais novo', async () => {
    let repetir;
    const enviados = [];
    ctx.alertaErro = (_erro, opcoes) => { repetir = opcoes.repetir; };
    ctx.api.salvarAnotacao = async (_slug, _campo, texto) => {
        enviados.push(texto);
        if (enviados.length === 1) throw new Error('Load failed');
    };
    await telaCaderno(estudo, ctx);
    const digitar = (texto) => {
        campo().value = texto;
        campo().dispatchEvent(new janela.Event('input'));
    };
    digitar('um');
    campo().dispatchEvent(new janela.Event('blur'));
    await espera();
    assert.equal(app.querySelector('.c-status').textContent, 'Não salvo');
    ctx.estado.anotacoes.teste.nota = 'um dois';
    repetir();
    await espera();
    assert.deepEqual(enviados, ['um', 'um dois']);
    assert.equal(app.querySelector('.c-status').textContent, 'Salvo');
});
