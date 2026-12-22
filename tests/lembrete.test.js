import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from '../api/lembrete.js';
import { eventoLembrete, linkGoogle, montarIcs } from '../src/estudos/lembrete-evento.js';
import { buscarEstudo } from '../src/estudos/conteudo/index.js';
import { calcularSequencia, semanaDe } from '../src/estudos/sequencia.js';

const estudo = buscarEstudo('365-dias-com-jesus-2027');
const em = (iso) => new Date(iso);

test('lembrete: começa com o plano, ou no próximo horário que ainda não passou', () => {
    assert.equal(eventoLembrete(estudo, '07:00', em('2026-12-22T12:00:00Z')).inicio, '20270101T070000');
    // 10 de março, 9h em São Paulo
    assert.equal(eventoLembrete(estudo, '21:30', em('2027-03-10T12:00:00Z')).inicio, '20270310T213000');
    assert.equal(eventoLembrete(estudo, '07:00', em('2027-03-10T12:00:00Z')).inicio, '20270311T070000');
    // já é dia 11 em UTC, mas ainda dia 10 em São Paulo
    assert.equal(eventoLembrete(estudo, '23:50', em('2027-03-11T01:00:00Z')).inicio, '20270310T235000');
    assert.equal(eventoLembrete(estudo, '23:50', em('2027-03-11T01:00:00Z')).fim, '20270311T000500');
});

test('lembrete: não existe depois do fim do plano, com hora inválida ou sem data fixa', () => {
    assert.ok(eventoLembrete(estudo, '07:00', em('2027-12-31T09:00:00Z')));
    assert.equal(eventoLembrete(estudo, '07:00', em('2027-12-31T12:00:00Z')), null);
    for (const hora of ['', '24:00', '7:00', null]) assert.equal(eventoLembrete(estudo, hora), null);
    assert.equal(eventoLembrete({ dias: [1] }, '07:00'), null);
});

test('lembrete: .ics repete todo dia até 31/12/2027, avisa na hora e respeita 75 bytes', () => {
    const agora = em('2026-12-22T12:00:00Z');
    const ics = montarIcs(eventoLembrete(estudo, '07:00', agora), agora);
    assert.match(ics, /DTSTART;TZID=America\/Sao_Paulo:20270101T070000\r\n/);
    assert.match(ics, /RRULE:FREQ=DAILY;UNTIL=20280101T025959Z\r\n/);
    assert.match(ics, /TRIGGER:PT0M\r\n/);
    assert.match(ics, /DTSTAMP:20261222T120000Z\r\n/);
    assert.ok(ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
    assert.ok(ics.replaceAll('\r\n ', '').includes('URL:https://www.magzs.com.br/estudos/#/365-dias-com-jesus-2027\r\n'));
});

test('lembrete: link do Google leva horário, fuso e repetição', () => {
    const p = new URL(linkGoogle(eventoLembrete(estudo, '07:00', em('2026-12-22T12:00:00Z')))).searchParams;
    assert.equal(p.get('dates'), '20270101T070000/20270101T071500');
    assert.equal(p.get('ctz'), 'America/Sao_Paulo');
    assert.equal(p.get('recur'), 'RRULE:FREQ=DAILY;UNTIL=20280101T025959Z');
});

test('/api/lembrete recusa estudo ou hora desconhecidos', () => {
    const pedir = (q) => GET(new Request(`https://x/api/lembrete?${q}`)).status;
    assert.equal(pedir('estudo=nao-existe&hora=07:00'), 400);
    assert.equal(pedir('estudo=365-dias-com-jesus-2027&hora=99:00'), 400);
});

const seq = (lidos, hoje) => calcularSequencia(new Set(lidos.map(String)), hoje);

test('sequência: conta até ontem enquanto hoje não foi lido', () => {
    assert.equal(seq([1, 2, 3], 4).dias, 3);
    assert.deepEqual(seq([1, 2, 3, 4], 4), { dias: 4, leuHoje: true, faltam: [], antes: 0, recuperada: 4 });
    assert.equal(seq([1, 2], 0).dias, 0);
});

test('sequência: ler os dias perdidos emenda com a anterior', () => {
    const perdeu = seq([1, 2, 3, 6], 6);
    assert.deepEqual(perdeu, { dias: 1, leuHoje: true, faltam: [4, 5], antes: 3, recuperada: 6 });
    assert.equal(seq([1, 2, 3, 4, 5, 6], 6).dias, perdeu.recuperada);
});

test('semana: a primeira do plano e depois os últimos 7 dias', () => {
    assert.deepEqual(semanaDe(0), [1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(semanaDe(20), [14, 15, 16, 17, 18, 19, 20]);
});
