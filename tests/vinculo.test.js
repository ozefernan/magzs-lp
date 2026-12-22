import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blocoVinculo, mesclar, nomeParecido, parecida, sugerir } from '../src/estudos/vinculo.js';

const esc = (s) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const pre = (id, nome, user_id = null) => ({ id, nome, celula: 'Teens', user_id });
const conta = (user_id, nome) => ({ user_id, nome, email: `${user_id}@exemplo.com`, email_confirmado: true });

test('nome parecido: primeiro nome e um sobrenome, sem acento nem "de"', () => {
    assert.ok(nomeParecido('José Antônio de Souza', 'jose souza'));
    assert.ok(!nomeParecido('Ana de Souza', 'Ana de Lima'));
    assert.ok(!nomeParecido('Ana Souza', 'Bia Souza'));
    assert.ok(!nomeParecido('Ana Souza', 'Ana'));
    assert.ok(!nomeParecido('', null));
});

test('parecida: também pelo WhatsApp, ou pelo primeiro nome com o nascimento', () => {
    const p = { nome: 'Ana Souza', whatsapp: '5511987654321', nascimento: '2010-05-01' };
    assert.ok(parecida(p, { nome: 'Aninha', whatsapp: '(11) 98765-4321' }));
    assert.ok(parecida(p, { nome: 'Ana', nascimento: '2010-05-01' }));
    assert.ok(!parecida(p, { nome: 'Bia', nascimento: '2010-05-01' }));
    assert.ok(!parecida({ nome: 'Ana', whatsapp: null, nascimento: null }, { nome: 'Ana' }));
});

test('mesclar: quem foi vinculado e tem cadastro aparece uma vez só, com os dados do cadastro', () => {
    const lista = mesclar([{ user_id: 'u1', nome: 'Ana S.', celula: 'UFC' }], [pre(1, 'Ana Souza', 'u1'), pre(2, 'Bia Lima', 'u2'), pre(3, 'Caio Reis')]);
    assert.deepEqual(lista.map((p) => [p.nome, p.conta]), [['Ana S.', 'completa'], ['Bia Lima', 'criada'], ['Caio Reis', 'nao']]);
    assert.equal(lista[0].pre.id, 1);
});

test('sugerir: só para quem está sem conta e só com contas ainda livres', () => {
    const lista = mesclar([], [pre(1, 'Ana Souza', 'u1'), pre(2, 'Ana Paula Souza'), pre(3, 'Caio Reis')]);
    const livres = sugerir(lista, [conta('u1', 'Ana Souza'), conta('u2', 'Ana Souza')]);
    assert.deepEqual(livres.map((c) => c.user_id), ['u2']);
    assert.deepEqual(lista.map((p) => p.parecidas?.map((c) => c.user_id)), [undefined, ['u2'], []]);
});

test('bloco do vínculo escapa o nome da conta e nada vem escolhido', () => {
    const [p] = mesclar([], [pre(1, 'Ana Souza')]);
    const livres = sugerir([p], [conta('u2', 'Ana <img> Souza')]);
    const html = blocoVinculo(p, livres, esc);
    assert.ok(html.includes('Ana &lt;img> Souza') && !html.includes('<img>') && !html.includes('selected'));
});
