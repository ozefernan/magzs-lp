import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { proximoMag } from '../src/encontro.js';
import { abasAdmin } from '../src/estudos/admin.js';
import { apagarNavegacao, atualizarNavegacao, ordemDaTela, secaoDa } from '../src/estudos/navegacao.js';

const com = (papel, permissoes = []) => ({ papel, permissoes, gcem: null });

function barra(slug, acesso) {
    globalThis.document = new JSDOM('<nav class="h-nav"></nav><nav class="h-nav"></nav>').window.document;
    atualizarNavegacao(slug, acesso);
    return [...document.querySelector('.h-nav').querySelectorAll('a')];
}
const nomes = (links) => links.map((a) => a.textContent.trim());

test('navegação: Liderança só aparece para quem tem alguma permissão, e com uma só abre direto a tela dela', () => {
    assert.deepEqual(nomes(barra('', com('integrante'))), ['Início', 'Mural', 'Estudos', 'Devocional']);
    const lider = barra('fotos', com('lider', ['fotos']));
    assert.equal(lider[4].getAttribute('href'), '#/fotos');
    // a permissão "integrantes" abre duas telas, e o líder cai direto no painel
    assert.equal(barra('', com('lider', ['integrantes']))[4].getAttribute('href'), '#/gcem');
    assert.equal(barra('', com('master'))[4].getAttribute('href'), '#/lideranca');
    apagarNavegacao();
    assert.equal(document.querySelectorAll('a').length, 0);
});

test('navegação: a parte atual fica marcada também dentro de um estudo', () => {
    const marcado = (slug) => nomes(barra(slug, com('master')).filter((a) => a.hasAttribute('aria-current')));
    assert.deepEqual(marcado(''), ['Início']);
    assert.deepEqual(marcado('365-dias-com-jesus-2027'), ['Estudos']);
    assert.deepEqual(marcado('devocional'), ['Devocional']);
    assert.deepEqual(marcado('diario/novo'), ['Devocional']);
    assert.deepEqual(marcado('revisar'), ['Liderança']);
    assert.deepEqual(marcado('acessos'), ['Liderança']);
    assert.deepEqual(marcado('mural'), ['Mural']);
    assert.deepEqual(marcado('avisos'), ['Liderança']);
    assert.deepEqual(marcado('perfil'), []);
    assert.equal(secaoDa('perfil'), 'conta');
});

test('navegação: a lista vem antes do detalhe, e as partes seguem a ordem da barra', () => {
    const ordem = ['', 'mural', 'estudos', 'som-do-chamado-2026', 'devocionais', 'devocional', 'lideranca', 'admin', 'perfil'].map(ordemDaTela);
    assert.deepEqual(ordem, [...ordem].sort((a, b) => a - b));
    assert.equal(new Set(ordem).size, ordem.length);
});

test('abas da liderança: só quando há mais de uma', () => {
    assert.equal(abasAdmin('Fotos', com('lider', ['fotos'])), '');
    assert.match(abasAdmin('Fotos', com('lider', ['fotos', 'feedbacks'])), /Feedbacks/);
});

test('voltar para a lista da liderança: só para quem passa por ela', () => {
    assert.match(abasAdmin('Fotos', com('lider', ['fotos', 'feedbacks'])), /a-voltar/);
    assert.doesNotMatch(abasAdmin('GCEM', com('lider', ['integrantes'])), /a-voltar/);
});

test('próximo MAG: sem data nas férias; depois, 1º ou 3º sábado', () => {
    const dia = (agora, volta) => proximoMag(new Date(agora), volta)?.toISOString().slice(0, 10) ?? null;
    assert.equal(dia('2027-01-10T12:00:00Z', ''), null);
    assert.equal(dia('2027-01-10T12:00:00Z', '2027-02-06'), '2027-02-06');
    assert.equal(dia('2027-02-08T12:00:00Z', '2027-02-06'), '2027-02-20');
});
