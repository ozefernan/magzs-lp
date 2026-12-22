import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from '../api/aniversarios.js';
import { enderecoCalendario, eventosAniversario, resumoPessoa } from '../src/estudos/aniversarios-evento.js';
import { proximosAniversarios, secaoAniversarios } from '../src/estudos/aniversarios.js';

const pessoa = (nome, nascimento) => ({ user_id: nome, nome, nascimento });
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

test('aniversários: um card por dia, com o nome escapado e sem a própria pessoa', () => {
    const d = new Date();
    const hoje = `2005-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const esc = (s) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;');
    const html = secaoAniversarios(
        [pessoa('<b>Ana', hoje), pessoa('Bia', hoje), pessoa('eu', hoje)],
        { esc, estado: { usuario: { id: 'eu' } } }
    );
    assert.ok(html.includes('&lt;b>Ana') && !html.includes('<b>Ana'));
    assert.equal(html.match(/class="n-data"/g).length, 1);
    assert.equal(html.match(/<small>/g).length, 2);
});

test('calendário: aviso às 9h do dia, todo ano, a partir do próximo', () => {
    const [ev] = eventosAniversario(['12-22|Ana|Teens'], new Date('2026-12-22T11:00:00Z')); // 8h em São Paulo
    assert.equal(ev.inicio, '20261222T090000');
    assert.equal(ev.regra, 'RRULE:FREQ=YEARLY');
    assert.equal(ev.titulo, 'Aniversário de Ana (Teens) • MAG');
    assert.equal(eventosAniversario(['12-22|Ana|'], new Date('2026-12-22T12:00:00Z'))[0].inicio, '20271222T090000');
});

test('calendário: 29/02 avisa no último dia de fevereiro', () => {
    const em = (iso) => eventosAniversario(['02-29|Bia|'], new Date(iso))[0];
    assert.equal(em('2027-01-10T12:00:00Z').inicio, '20270228T090000');
    assert.equal(em('2027-03-10T12:00:00Z').inicio, '20280229T090000');
    assert.equal(em('2027-01-10T12:00:00Z').regra, 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1');
});

test('calendário: não leva sobrenome, idade nem ano de nascimento', () => {
    const p = { ...pessoa('Ana|x Souza Lima', '2009-12-22'), celula: 'Teens' };
    assert.equal(resumoPessoa(p), '12-22|Ana x|Teens');
    assert.ok(!/Souza|2009/.test(enderecoCalendario([p])));
});

test('/api/aniversarios: um evento por pessoa, sem repetir o identificador', async () => {
    const galera = [pessoa('Ana Souza', '2009-12-22'), pessoa('Ana Lima', '2008-12-22'), pessoa('João', '2005-03-01')];
    const r = GET(new Request(`https://x${enderecoCalendario(galera)}`));
    assert.match(r.headers.get('Content-Type'), /text\/calendar/);
    const ics = (await r.text()).replaceAll('\r\n ', '');
    assert.equal(ics.match(/BEGIN:VEVENT/g).length, 3);
    assert.equal(ics.match(/BEGIN:VCALENDAR/g).length, 1);
    assert.equal(new Set(ics.match(/UID:.*/g)).size, 3);
    assert.match(ics, /SUMMARY:Aniversário de João • MAG/);
});

test('/api/aniversarios recusa pedido vazio, data que não existe e texto grande', () => {
    const pedir = (...p) => GET(new Request(`https://x/api/aniversarios?${new URLSearchParams(p.map((v) => ['p', v]))}`)).status;
    assert.equal(pedir(), 400);
    for (const ruim of ['02-30|Ana|', '13-01|Ana|', '12-22||Teens', 'Ana', `12-22|${'a'.repeat(41)}|`]) assert.equal(pedir('12-22|Ana|', ruim), 400);
});
