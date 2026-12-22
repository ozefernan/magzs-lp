import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from '../api/aniversarios.js';
import { eventoAniversarios } from '../src/estudos/aniversarios-evento.js';
import { proximosAniversarios, secaoAniversarios } from '../src/estudos/aniversarios.js';
import { linkWhatsapp } from '../src/estudos/mascaras.js';

const pessoa = (nome, nascimento, extra) => ({ user_id: nome, nome, nascimento, ...extra });
const resumo = (lista) => lista.map((a) => [a.pessoa.nome, a.faltam, a.anos]);

test('aniversários: de hoje em diante, em ordem, virando o ano', () => {
    const galera = [
        pessoa('Janeiro', '2010-01-02'), pessoa('Ontem', '2008-12-28'), pessoa('Hoje', '2009-12-29'),
        pessoa('Longe', '2009-03-01'), pessoa('Sem data', null), pessoa('Amanhã', '2011-12-30'),
    ];
    // 23h: o que conta é o dia, não a hora
    assert.deepEqual(resumo(proximosAniversarios(galera, 6, new Date(2026, 11, 29, 23))), [['Hoje', 0, 17], ['Amanhã', 1, 15], ['Janeiro', 4, 17]]);
});

test('aniversários: 29/02 vale em 28/02 nos anos comuns', () => {
    const bia = [pessoa('Bia', '2008-02-29')];
    assert.deepEqual(resumo(proximosAniversarios(bia, 0, new Date(2027, 1, 28))), [['Bia', 0, 19]]);
    assert.deepEqual(resumo(proximosAniversarios(bia, 1, new Date(2028, 1, 28))), [['Bia', 1, 20]]);
});

test('aniversários: lista escapa o nome e não inclui a própria pessoa', () => {
    globalThis.navigator ??= { userAgent: '' };
    const d = new Date();
    const hoje = `2005-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const esc = (s) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;');
    const html = secaoAniversarios(
        [pessoa('<b>Ana', hoje, { whatsapp: '(11) 90000-0000' }), pessoa('eu', hoje)],
        { esc, estado: { usuario: { id: 'eu' } } }
    );
    assert.ok(html.includes('&lt;b>Ana') && !html.includes('<b>Ana'));
    assert.equal(html.match(/<li/g).length, 1);
    assert.ok(html.includes('https://wa.me/5511900000000?text='));
});

test('whatsapp: completa o 55 só quando falta', () => {
    assert.equal(linkWhatsapp('(11) 90000-0000'), 'https://wa.me/5511900000000');
    assert.equal(linkWhatsapp('+55 11 90000-0000'), 'https://wa.me/5511900000000');
    assert.equal(linkWhatsapp(null), null);
});

test('lembrete semanal: próxima segunda às 9h de São Paulo', () => {
    const inicio = (iso) => eventoAniversarios(new Date(iso)).inicio;
    assert.equal(inicio('2026-12-22T12:00:00Z'), '20261228T090000'); // terça
    assert.equal(inicio('2026-12-28T11:00:00Z'), '20261228T090000'); // segunda, 8h
    assert.equal(inicio('2026-12-28T12:00:00Z'), '20270104T090000'); // segunda, 9h
});

test('/api/aniversarios devolve o calendário', async () => {
    const r = GET();
    assert.match(r.headers.get('Content-Type'), /text\/calendar/);
    assert.match(await r.text(), /RRULE:FREQ=WEEKLY;BYDAY=MO\r\n/);
});
