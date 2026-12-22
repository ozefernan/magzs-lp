import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { avisar, avisarErro, fecharAvisos, iniciarAvisos } from '../src/estudos/avisos.js';
import { comPrazo, ErroClaro, explicarErro, insistir } from '../src/estudos/erros.js';

const site = { online: true, host: 'www.magzs.com.br' };
const falha = (message, extra) => Object.assign(new Error(message), extra);

test('queda de conexão vira texto em português em qualquer navegador', () => {
    // o banco devolve a mesma falha com "TypeError: " na frente
    for (const texto of ['Load failed', 'Failed to fetch', 'NetworkError when attempting to fetch resource.', 'TypeError: Load failed']) {
        assert.deepEqual(explicarErro(falha(texto), site), { tipo: 'rede', texto: 'A conexão falhou. Confira sua internet.' });
    }
    assert.match(explicarErro(falha('Load failed'), { ...site, online: false }).texto, /sem internet/);
    assert.match(explicarErro(falha('Load failed'), { online: true, host: 'magzs-lp-x.vercel.app' }).texto, /www\.magzs\.com\.br/);
});

test('cada tipo de falha tem seu texto, e nenhum em inglês escapa', () => {
    const tipo = (message, extra) => explicarErro(falha(message, extra), site).tipo;
    assert.equal(tipo('Invalid email or password', { code: 'invalid_credentials' }), 'dado');
    assert.equal(explicarErro(falha('User already exists. Use another email.', { code: 'validation_failed' }), site).texto, 'Já existe uma conta com esse e-mail. Tente entrar.');
    assert.equal(tipo('Too many requests', { code: 'over_request_rate_limit' }), 'limite');
    assert.equal(tipo('JWT expired', { code: 'PGRST301' }), 'sessao');
    assert.equal(tipo('AuthApiError: Invalid or expired session token', { code: '' }), 'sessao');
    assert.equal(tipo('permission denied for schema estudos', { code: '42501' }), 'permissao');
    assert.doesNotMatch(explicarErro(falha('permission denied for schema estudos', { code: '42501' }), site).texto, /denied/);
    assert.equal(explicarErro(falha('Só o master vincula contas.', { code: '42501' }), site).texto, 'Só o master vincula contas.');
    assert.equal(explicarErro(new ErroClaro('formato não aceito'), site).texto, 'formato não aceito');
    assert.deepEqual(explicarErro(falha('HTTP 503 '), site), explicarErro(undefined, site));
});

test('insistir tenta de novo só quando a conexão falha', async () => {
    let vezes = 0;
    const ok = await insistir(async () => { if (++vezes === 1) throw falha('Load failed'); return 'ok'; }, { espera: 0 });
    assert.deepEqual([ok, vezes], ['ok', 2]);
    vezes = 0;
    await assert.rejects(insistir(async () => { vezes++; throw falha('Invalid', { code: 'invalid_credentials' }); }, { espera: 0 }));
    assert.equal(vezes, 1);
});

test('pedido sem resposta vira falha de conexão', async () => {
    const erro = await comPrazo(new Promise(() => {}), 5).catch((e) => e);
    assert.equal(explicarErro(erro, site).tipo, 'rede');
});

test('aviso: tenta de novo, não repete o mesmo e deixa o erro de campo no formulário', (t) => {
    t.mock.method(console, 'error', () => {});
    t.mock.timers.enable({ apis: ['setTimeout'] });
    globalThis.document = new JSDOM('').window.document;
    const avisos = () => [...document.querySelectorAll('.aviso')];
    let tentativas = 0;
    const rede = falha('Load failed');
    avisarErro(rede, { oque: 'Não foi possível entrar.', repetir: () => tentativas++ });
    avisarErro(rede, { oque: 'Não foi possível entrar.', repetir: () => tentativas++ });
    assert.equal(avisos().length, 1);
    t.mock.timers.tick(60_000);
    assert.equal(avisos().length, 1, 'com botão, espera a pessoa');
    document.querySelector('.aviso-acao').click();
    assert.deepEqual([tentativas, avisos().length], [1, 0]);

    let noCampo = '';
    avisarErro(falha('x', { code: 'invalid_credentials' }), { campo: (texto) => { noCampo = texto; } });
    assert.deepEqual([noCampo, avisos().length], ['E-mail ou senha incorretos.', 0]);

    let entrou = false;
    iniciarAvisos(() => { entrou = true; });
    avisarErro(falha('JWT expired', { code: 'PGRST301' }), { repetir() {} });
    document.querySelector('.aviso-acao').click();
    assert.ok(entrou);

    avisar('some sozinho');
    t.mock.timers.tick(7000);
    assert.equal(avisos().length, 0);
    fecharAvisos();
});
