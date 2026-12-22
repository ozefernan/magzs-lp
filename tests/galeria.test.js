import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apagar, listarAlbuns, receberFoto, responder } from '../api/_lib/galeria.js';
import { comSlug } from '../src/galeria/comum.js';
import { caber } from '../src/estudos/imagem.js';

const ALBUM = '0b9f6c1e-1111-4222-8333-444455556666';
const JPEG = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2])], { type: 'image/jpeg' });

/** Banco e armazenamento de mentira; `admin` diz o que o RLS devolveria */
function cenario({ admin = true, falhaAoGravar = false, falhaNoEnvio = false } = {}) {
    const feito = { enviados: [], apagados: [], banco: [] };
    const fetch = async (url, { method = 'GET' } = {}) => {
        const caminho = url.split('/rest/v1/')[1];
        if (!caminho) return Response.json({ token: 'anonimo' });
        feito.banco.push(`${method} ${caminho}`);
        if (caminho.startsWith('admins')) return Response.json(admin ? [{ user_id: 'u' }] : []);
        if (method === 'POST') return falhaAoGravar ? new Response('erro', { status: 409 }) : Response.json([{ id: 'f' }], { status: 201 });
        if (method === 'DELETE') return new Response(null, { status: 204 });
        if (caminho.startsWith('albuns')) return Response.json([{ id: 'a', titulo: 'A', data: '2026-12-04' }, { id: 'vazio', titulo: 'B', data: '2026-01-01' }]);
        return Response.json([{ album_id: 'a', src: 'grande', mini: 'mini', largura: 3, altura: 2 }]);
    };
    const put = async (nome) => {
        if (falhaNoEnvio && nome.endsWith('-mini.jpg')) throw new Error('sem espaço');
        feito.enviados.push(nome);
        return { url: `https://x/${nome}` };
    };
    const del = async (urls) => { feito.apagados.push(...urls); };
    return { feito, fetch, put, del };
}

function pedido({ token = 't', arquivo = JPEG, album = ALBUM } = {}) {
    const body = new FormData();
    for (const [c, v] of Object.entries({ album, largura: '3', altura: '2', ordem: '1', grande: arquivo, mini: arquivo })) body.append(c, v);
    return new Request('https://site/api/fotos', { method: 'POST', body, headers: token ? { Authorization: `Bearer ${token}` } : {} });
}

test('a lista aberta esconde evento sem foto e não mostra dados internos', async () => {
    assert.deepEqual(await listarAlbuns(cenario()), [
        { id: 'a', titulo: 'A', data: '2026-12-04', slug: 'a', fotos: [{ src: 'grande', mini: 'mini', largura: 3, altura: 2 }] },
    ]);
});

test('liderança envia: grava os dois tamanhos', async () => {
    const c = cenario();
    assert.equal((await responder(() => receberFoto(pedido(), c))).status, 200);
    assert.equal(c.feito.enviados.length, 2);
    assert.deepEqual(c.feito.apagados, []);
});

test('sem login, sem ser da liderança ou com arquivo que não é foto, nada é gravado', async () => {
    for (const [status, req, opcoes] of [
        [401, pedido({ token: '' })],
        [403, pedido(), { admin: false }],
        [400, pedido({ arquivo: new Blob(['<script>']) })],
        [400, pedido({ album: '../x' })],
    ]) {
        const c = cenario(opcoes);
        assert.equal((await responder(() => receberFoto(req, c))).status, status);
        assert.deepEqual(c.feito.enviados, []);
    }
});

test('se o envio falhar no meio, não sobra arquivo público', async () => {
    for (const [opcoes, sobras] of [[{ falhaAoGravar: true }, 2], [{ falhaNoEnvio: true }, 1]]) {
        const c = cenario(opcoes);
        assert.equal((await responder(() => receberFoto(pedido(), c))).status, 502);
        assert.equal(c.feito.apagados.length, sobras);
    }
});

test('apagar tira os arquivos e a linha; quem não é da liderança não apaga', async () => {
    const req = () => new Request(`https://site/api/fotos?album=${ALBUM}`, { method: 'DELETE', headers: { Authorization: 'Bearer t' } });
    const c = cenario();
    assert.equal((await responder(() => apagar(req(), c))).status, 200);
    assert.deepEqual(c.feito.apagados, ['grande', 'mini']);
    assert.equal(c.feito.banco.at(-1), `DELETE albuns?id=eq.${ALBUM}`);

    const d = cenario({ admin: false });
    assert.equal((await responder(() => apagar(req(), d))).status, 403);
    assert.deepEqual(d.feito.apagados, []);
});

test('endereço dos eventos: sem acento e sem repetir', () => {
    const slugs = comSlug([{ id: 'aaaa1', titulo: 'Acampa 2K26' }, { id: 'bbbb1', titulo: 'Culto de Páscoa' }, { id: 'cccc1', titulo: 'Culto de pascoa' }]).map((a) => a.slug);
    assert.deepEqual(slugs, ['acampa-2k26', 'culto-de-pascoa-bbbb', 'culto-de-pascoa-cccc']);
});

test('foto reduzida mantém a proporção e nunca aumenta', () => {
    assert.deepEqual(caber(6000, 4000, 1600), { largura: 1600, altura: 1067 });
    assert.deepEqual(caber(800, 600, 1600), { largura: 800, altura: 600 });
});
