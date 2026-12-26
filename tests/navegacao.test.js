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
    assert.deepEqual(nomes(barra('', com('integrante'))), ['Início', 'Estudos', 'Devocional']);
    const lider = barra('fotos', com('lider', ['fotos']));
    assert.equal(lider[3].getAttribute('href'), '#/fotos');
    // a permissão "integrantes" sem GCEM abre duas telas, e o líder cai direto no painel
    assert.equal(barra('', com('lider', ['integrantes']))[3].getAttribute('href'), '#/gcem');
    assert.equal(barra('', com('master'))[3].getAttribute('href'), '#/lideranca');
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
    assert.deepEqual(marcado('mural'), ['Início']);
    assert.deepEqual(marcado('avisos'), ['Liderança']);
    assert.deepEqual(marcado('perfil'), []);
    assert.equal(secaoDa('perfil'), 'conta');
});

test('navegação: o ponto de aviso novo fica no Início, por onde se chega ao mural', () => {
    barra('estudos', com('integrante'));
    atualizarNavegacao('estudos', com('integrante'), true);
    assert.equal(document.querySelector('.h-ponto').closest('a').getAttribute('href'), '#/');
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

test('abas da liderança: quem acompanha um GCEM vê as pessoas no painel, sem a lista repetida', () => {
    const lider = { papel: 'lider', permissoes: ['integrantes', 'fotos'], gcem: 'Teens' };
    assert.doesNotMatch(abasAdmin('GCEM', lider), /Integrantes/);
    assert.equal(abasAdmin('GCEM', { ...lider, permissoes: ['integrantes'] }), '');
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
