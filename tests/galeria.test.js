import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarDrive } from '../api/_lib/drive.js';
import { abrirFoto, apagar, criarEvento, editarEvento, exigirAdmin, listarEventos, receberFoto, responder } from '../api/_lib/galeria.js';
import { comSlug } from '../src/galeria/comum.js';
import { caber } from '../src/estudos/imagem.js';

const PASTA = 'application/vnd.google-apps.folder';

/** Google Drive de mentira, com o mesmo formato de pedidos e respostas do verdadeiro */
function cenario() {
    const arquivos = new Map();
    let n = 0;
    const guardar = (dados) => {
        const id = `arquivo-${String(++n).padStart(4, '0')}`;
        arquivos.set(id, { id, trashed: false, ...dados });
        return id;
    };
    const naLixeira = (f) => f.trashed || (f.parents ?? []).some((p) => arquivos.has(p) && naLixeira(arquivos.get(p)));
    const fetch = async (endereco, { method = 'GET', body } = {}) => {
        const url = new URL(endereco);
        if (url.host === 'oauth2.googleapis.com') return Response.json({ access_token: 't', expires_in: 3600 });
        if (url.host === 'mini.google') return new Response(`mini${url.pathname}`, { headers: { 'Content-Type': 'image/jpeg' } });
        if (url.pathname.startsWith('/upload/')) {
            const texto = body.toString('latin1');
            const dados = JSON.parse(Buffer.from(texto.split('\r\n\r\n')[1].split('\r\n--')[0], 'latin1').toString());
            return Response.json({ id: guardar({ ...dados, bytes: texto.split('image/jpeg\r\n\r\n')[1].split('\r\n--')[0] }) });
        }
        const id = url.pathname.split('/files/')[1];
        if (method === 'POST') return Response.json({ id: guardar(JSON.parse(body)) });
        if (!id) {
            const files = [...arquivos.values()].filter((f) => f.appProperties?.galeria === 'mag' && !naLixeira(f));
            // uma página por vez, para garantir que todas são lidas
            const i = Number(url.searchParams.get('pageToken') ?? 0);
            return Response.json({ files: files.slice(i, i + 2), ...(i + 2 < files.length && { nextPageToken: String(i + 2) }) });
        }
        const f = arquivos.get(id);
        if (!f) return new Response('', { status: 404 });
        if (method === 'PATCH') {
            const { appProperties, ...dados } = JSON.parse(body);
            Object.assign(f, dados, { appProperties: { ...f.appProperties, ...appProperties } });
            return Response.json({ id });
        }
        if (url.searchParams.get('alt') === 'media') return new Response(f.bytes);
        return Response.json({ ...f, trashed: naLixeira(f) });
    };
    return { arquivos, guardar, drive: criarDrive({ fetch, env: {} }) };
}

const pedido = (caminho, method = 'GET', body) => new Request(`https://site/api/${caminho}`, { method, body });
const evento = (titulo, data) => pedido('eventos', 'POST', JSON.stringify({ titulo, data }));
function foto(id, ordem = 1, conteudo = [0xff, 0xd8, 0xff, 1]) {
    const body = new FormData();
    for (const [c, v] of Object.entries({ evento: id, largura: '3', altura: '2', ordem: String(ordem) })) body.append(c, v);
    body.append('foto', new Blob([new Uint8Array(conteudo)]));
    return pedido('fotos', 'POST', body);
}
const status = async (acao) => (await responder(acao)).status;

test('evento vira pasta, foto vira arquivo, e a lista segue a data e a ordem de envio', async () => {
    const c = cenario();
    const antigo = await criarEvento(evento('Culto de Páscoa', '2026-04-05'), c);
    const novo = await criarEvento(evento(' Acampa 2K26 ', '2026-12-04'), c);
    const segunda = await receberFoto(foto(novo.id, 20), c);
    const primeira = await receberFoto(foto(novo.id, 3), c);

    const lista = await listarEventos(c);
    assert.deepEqual(lista.map((e) => [e.titulo, e.slug, e.data]), [['Acampa 2K26', 'acampa-2k26', '2026-12-04'], ['Culto de Páscoa', 'culto-de-pascoa', '2026-04-05']]);
    assert.deepEqual(lista[0].fotos.map((f) => f.id), [primeira.id, segunda.id]);
    assert.deepEqual([lista[0].fotos[0].largura, lista[0].fotos[0].altura], [3, 2]);
    assert.equal([...c.arquivos.values()].filter((f) => f.appProperties.tipo === 'principal').length, 1);
    assert.equal(c.arquivos.get(antigo.id).mimeType, PASTA);

    await editarEvento(pedido(`eventos?id=${antigo.id}`, 'PATCH', JSON.stringify({ titulo: 'Páscoa', data: '2027-03-28' })), c);
    assert.deepEqual((await listarEventos(c)).map((e) => e.titulo), ['Páscoa', 'Acampa 2K26']);
});

test('foto: abre a grande e a miniatura; sem miniatura pronta, mostra a grande por pouco tempo', async () => {
    const c = cenario();
    const { id } = await criarEvento(evento('Acampa', '2026-12-04'), c);
    const f = await receberFoto(foto(id), c);
    const abrir = (busca) => abrirFoto(pedido(`foto?id=${f.id}${busca}`), c);
    assert.deepEqual([...new Uint8Array(await (await abrir('')).arrayBuffer())].length > 0, true);
    assert.match((await abrir('&mini')).headers.get('cache-control'), /max-age=60,/);
    c.arquivos.get(f.id).thumbnailLink = 'https://mini.google/abc=s220';
    const mini = await abrir('&mini');
    assert.equal(await mini.text(), 'mini/abc=s800');
    assert.match(mini.headers.get('cache-control'), /max-age=3600/);
});

test('arquivos do hub do acampa nunca aparecem, abrem ou são apagados por aqui', async () => {
    const c = cenario();
    const id = c.guardar({ name: 'registro', bytes: 'x', appProperties: { acamp: '2k26', camperId: '7' } });
    assert.deepEqual(await listarEventos(c), []);
    assert.equal(await status(() => abrirFoto(pedido(`foto?id=${id}`), c)), 404);
    for (const tipo of ['foto', 'evento']) assert.equal(await status(() => apagar(pedido(`x?id=${id}`, 'DELETE'), tipo, c)), 404);
    assert.equal(c.arquivos.get(id).trashed, false);
});

test('apagar manda para a lixeira; apagar o evento tira as fotos do site', async () => {
    const c = cenario();
    const { id } = await criarEvento(evento('Acampa', '2026-12-04'), c);
    const [a, b] = [await receberFoto(foto(id, 1), c), await receberFoto(foto(id, 2), c)];
    await apagar(pedido(`fotos?id=${a.id}`, 'DELETE'), 'foto', c);
    assert.deepEqual((await listarEventos(c))[0].fotos.map((f) => f.id), [b.id]);
    await apagar(pedido(`eventos?id=${id}`, 'DELETE'), 'evento', c);
    assert.deepEqual(await listarEventos(c), []);
    assert.equal(await status(() => abrirFoto(pedido(`foto?id=${b.id}`), c)), 404);
    assert.equal(await status(() => receberFoto(foto(id), c)), 404);
});

test('recusa dados inválidos sem gravar nada', async () => {
    const c = cenario();
    const { id } = await criarEvento(evento('Acampa', '2026-12-04'), c);
    const antes = c.arquivos.size;
    assert.equal(await status(() => criarEvento(evento(' ', '2026-12-04'), c)), 400);
    assert.equal(await status(() => criarEvento(evento('X', '2026-13-40'), c)), 400);
    assert.equal(await status(() => receberFoto(foto(id, 1, [60, 115, 99]), c)), 400);
    assert.equal(await status(() => receberFoto(foto('../../x'), c)), 400);
    assert.equal(c.arquivos.size, antes);
});

test('só a liderança passa', async () => {
    const com = (autorizacao, resposta) =>
        status(async () => {
            const request = new Request('https://site', { headers: autorizacao ? { Authorization: autorizacao } : {} });
            await exigirAdmin(request, { fetch: async () => resposta });
            return {};
        });
    assert.equal(await com(null), 401);
    assert.equal(await com('Bearer velho', new Response('', { status: 401 })), 401);
    assert.equal(await com('Bearer membro', Response.json([])), 403);
    assert.equal(await com('Bearer admin', Response.json([{ user_id: 'u' }])), 200);
});

test('endereço dos eventos: sem acento e sem repetir', () => {
    const slugs = comSlug([{ id: 'aaaa1', titulo: 'Acampa 2K26' }, { id: 'bbbb1', titulo: 'Culto de Páscoa' }, { id: 'cccc1', titulo: 'Culto de pascoa' }]).map((a) => a.slug);
    assert.equal(slugs[0], 'acampa-2k26');
    assert.equal(new Set(slugs).size, 3);
});

test('foto reduzida mantém a proporção e nunca aumenta', () => {
    assert.deepEqual(caber(6000, 4000, 1600), { largura: 1600, altura: 1067 });
    assert.deepEqual(caber(800, 600, 1600), { largura: 800, altura: 600 });
});
