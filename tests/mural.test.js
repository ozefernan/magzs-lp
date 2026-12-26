import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blocoMural, cartaz, horaCurta, noMural, publicadoEm, temAvisoNovo } from '../src/estudos/mural.js';
import { conferirAviso } from '../src/estudos/publicar.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const agora = new Date('2027-01-14T10:00:00-03:00');
const aviso = (dados) => ({ id: dados.titulo, texto: '', modelo: 'titulo', fundo: 'claro', data: null, hora: null, link: null, ate: '2027-02-28', destaque: false, criado_em: '2027-01-10T12:00:00Z', ...dados });

test('mural: destaque primeiro, depois eventos por data e recados do mais novo; quem passou do prazo sai', () => {
    const lista = [
        aviso({ titulo: 'recado antigo' }),
        aviso({ titulo: 'recado novo', criado_em: '2027-01-13T12:00:00Z' }),
        aviso({ titulo: 'evento longe', data: '2027-02-20' }),
        aviso({ titulo: 'evento perto', data: '2027-01-16' }),
        aviso({ titulo: 'último dia', ate: '2027-01-14', destaque: true }),
        aviso({ titulo: 'saiu', ate: '2027-01-13' }),
    ];
    assert.deepEqual(noMural(lista, agora).map((a) => a.titulo), ['último dia', 'evento perto', 'evento longe', 'recado novo', 'recado antigo']);
});

test('mural: horário e tempo de publicação em texto curto', () => {
    assert.equal(horaCurta('18:00:00'), '18h');
    assert.equal(horaCurta('09:30'), '9h30');
    assert.equal(publicadoEm('2027-01-14T03:30:00Z', agora), 'Hoje');
    assert.equal(publicadoEm('2027-01-13T12:00:00Z', agora), 'Ontem');
    assert.equal(publicadoEm('2027-01-10T12:00:00Z', agora), 'Há 4 dias');
});

test('mural: o ponto do menu só acende com aviso no ar mais novo que a última visita', () => {
    const avisos = [aviso({ titulo: 'a', ate: '2999-01-01' }), aviso({ titulo: 'saiu', ate: '2020-01-01', criado_em: '2027-01-12T12:00:00Z' })];
    assert.ok(temAvisoNovo({ avisos, muralVisto: '' }));
    assert.ok(!temAvisoNovo({ avisos, muralVisto: avisos[0].criado_em }));
    assert.ok(!temAvisoNovo({ avisos, muralVisto: null }));
    assert.match(cartaz(avisos[0], esc, { novo: true }), /Novo/);
    assert.doesNotMatch(cartaz(avisos[0], esc), /Novo/);
});

test('cartaz: o que a liderança escreve nunca vira HTML', () => {
    const html = cartaz(aviso({ titulo: '<img src=x onerror=alert(1)>', texto: '<b>oi</b>', link: 'https://a.com/"onclick="x' }), esc);
    assert.doesNotMatch(html, /<img|<b>oi|"onclick/);
});

test('Início: sem aviso no ar, o mural não aparece', () => {
    assert.equal(blocoMural([], esc), '');
});

test('publicar: confere os campos e completa o link', () => {
    const dados = { titulo: ' Noite de jogos ', texto: '', modelo: 'titulo', fundo: 'claro', data: '', hora: '', link: '', ate: '2027-01-20' };
    const conferir = (mudanca, foto = null) => conferirAviso({ ...dados, ...mudanca }, foto, '2027-01-14');
    assert.deepEqual(conferir({}).aviso, { titulo: 'Noite de jogos', texto: '', modelo: 'titulo', fundo: 'claro', foto: null, data: null, hora: null, link: null, ate: '2027-01-20', destaque: false });
    assert.equal(conferir({ link: 'forms.gle/abc' }).aviso.link, 'https://forms.gle/abc');
    for (const link of ['javascript:alert(1)', 'http://site.com', 'https://', 'duas palavras']) assert.equal(conferir({ link }).campo, 'link', link);
    assert.equal(conferir({ titulo: '  ' }).campo, 'titulo');
    assert.equal(conferir({ modelo: 'data' }).campo, 'data');
    assert.equal(conferir({ hora: '18:00' }).campo, 'data');
    assert.equal(conferir({ fundo: 'foto' }).campo, 'arquivo');
    assert.equal(conferir({ ate: '2027-01-13' }).campo, 'ate');
    // a foto só vai para o banco quando é o fundo escolhido
    assert.equal(conferir({}, 'data:image/jpeg;base64,AA').aviso.foto, null);
});
