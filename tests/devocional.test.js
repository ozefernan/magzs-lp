import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { JSDOM } from 'jsdom';
import { GET } from '../api/devocional.js';
import { agendaDaBusca, agendaPadrao, buscaDaAgenda, eventoDevocional, horarios } from '../src/estudos/devocional-evento.js';
import { linkGoogle, montarIcs } from '../src/estudos/lembrete-evento.js';
import { botoesCalendario } from '../src/estudos/calendario.js';
import { cartaoAgenda, telaDevocional } from '../src/estudos/devocional.js';

// terça, 22/12/2026, 9h em São Paulo
const agora = new Date('2026-12-22T12:00:00Z');
const agenda = (extra) => ({ ...agendaPadrao(), ...extra });

test('devocional: começa no próximo dia escolhido e soma os momentos', () => {
    assert.equal(eventoDevocional(agenda(), agora).inicio, '20261223T070000');
    assert.equal(eventoDevocional(agenda(), agora).fim, '20261223T072000');
    assert.equal(eventoDevocional(agenda({ hora: '21:00', dias: [2] }), agora).inicio, '20261222T210000');
    assert.equal(eventoDevocional(agenda({ dias: [2] }), agora).inicio, '20261229T070000');
    assert.equal(eventoDevocional(agenda({ hora: '23:50', dias: [2] }), agora).fim, '20261223T001000');
    assert.deepEqual(horarios(agenda({ hora: '23:50' })), ['23:50', '23:55', '00:05']);
});

test('devocional: repetição diária ou nos dias da semana', () => {
    assert.equal(eventoDevocional(agenda(), agora).regra, 'RRULE:FREQ=DAILY');
    assert.equal(eventoDevocional(agenda({ dias: [1, 3] }), agora).regra, 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE');
});

test('devocional: incompleto não vira evento', () => {
    for (const falta of [{ momentos: [] }, { dias: [] }, { hora: '' }, { momentos: [{ nome: ' ', min: 5 }] }]) {
        assert.equal(eventoDevocional(agenda(falta), agora), null);
    }
});

test('devocional: nomes com símbolos chegam iguais ao calendário', () => {
    const a = agenda({ momentos: [{ nome: 'Oração, eu & você; 1|2', min: 5 }] });
    assert.deepEqual(agendaDaBusca(new URLSearchParams(buscaDaAgenda(a))), a);
    const ics = montarIcs(eventoDevocional(a, agora), agora).replaceAll('\r\n ', '');
    assert.ok(ics.includes('DESCRIPTION:07:00 Oração\\, eu & você\\; 1|2 (5 min)\\n'));
    assert.match(new URL(linkGoogle(eventoDevocional(a, agora))).searchParams.get('details'), /^07:00 Oração, eu & você; 1\|2 \(5 min\)\n/);
});

test('/api/devocional devolve o .ics e recusa dados inválidos', async () => {
    const pedir = (q) => GET(new Request(`https://x/api/devocional?${q}`));
    const ok = pedir(buscaDaAgenda(agenda()));
    assert.equal(ok.status, 200);
    assert.match(ok.headers.get('content-type'), /text\/calendar/);
    for (const q of ['', 'hora=07:00&dias=1', 'hora=07:00&dias=9&m=5|A', 'hora=99:00&dias=1&m=5|A', 'hora=07:00&dias=1&m=7000|A', `hora=07:00&dias=1${'&m=5|A'.repeat(11)}`]) {
        assert.equal(pedir(q).status, 400, q);
    }
    // quebra de linha no nome não cria linhas novas no arquivo
    const texto = await pedir('hora=07:00&dias=1&m=5|A%0D%0AATTENDEE:x').text();
    assert.doesNotMatch(texto, /^ATTENDEE/m);
});

let janela, app, banco, ctx;
beforeEach(() => {
    janela = new JSDOM('<div id="app"></div>', { url: 'https://x/estudos/#/devocional' }).window;
    globalThis.document = janela.document;
    globalThis.location = janela.location;
    app = janela.document.getElementById('app');
    banco = {};
    ctx = {
        app, esc: String, voltar: () => '', setCarregando() {}, alertaErro() {},
        estado: { usuario: { id: 'eu' }, anotacoes: {} },
        api: {
            carregarAnotacoes: async () => ({ ...banco }),
            salvarAnotacao: async (slug, campo, texto) => { banco[campo] = texto; },
        },
    };
});
const nomes = () => [...app.querySelectorAll('.d-nome input')].map((el) => el.value);

test('tela: adicionar, mover e tirar momentos salva a agenda na conta', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    await telaDevocional(ctx);
    app.querySelector('[data-adicionar="5"]').click();
    app.querySelector('[data-i="3"] [data-mover="-1"]').click();
    app.querySelector('[data-i="0"] [data-tirar]').click();
    assert.deepEqual(nomes(), ['Leitura da Bíblia', 'Gratidão', 'Oração']);
    t.mock.timers.tick(1000);
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(JSON.parse(banco.agenda).momentos.map((m) => m.nome), nomes());
    ctx.estado.anotacoes = {};
    await telaDevocional(ctx);
    assert.deepEqual(nomes(), ['Leitura da Bíblia', 'Gratidão', 'Oração']);
});

test('tela: adicionar ao calendário sem mudar nada também salva a agenda', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    await telaDevocional(ctx);
    t.mock.timers.tick(1000);
    assert.equal(banco.agenda, undefined);
    app.querySelector('[data-calendario]').click();
    t.mock.timers.tick(1);
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(JSON.parse(banco.agenda), agendaPadrao());
});

test('tela: se a agenda não carrega, não abre a padrão por cima', async (t) => {
    t.mock.method(console, 'error', () => {});
    ctx.api.carregarAnotacoes = async () => { throw new Error('rede'); };
    await telaDevocional(ctx);
    assert.deepEqual(nomes(), []);
    assert.ok(app.querySelector('#recarregar'));
});

test('calendário: o botão principal segue o aparelho', (t) => {
    const principal = (ua) => {
        t.mock.getter(globalThis.navigator, 'userAgent', () => ua);
        const tipo = botoesCalendario().match(/class="btn cheio" data-calendario="(\w+)"/)[1];
        t.mock.restoreAll();
        return tipo;
    };
    assert.equal(principal('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'), 'ics');
    assert.equal(principal('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), 'ics');
    assert.equal(principal('Mozilla/5.0 (Linux; Android 15; Pixel 9)'), 'google');
    assert.equal(principal('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'google');
});

test('card: convite para quem não montou, resumo para quem já tem agenda', () => {
    assert.match(cartaoAgenda(null, String), /Monte seu devocional/);
    const resumo = cartaoAgenda(agenda({ dias: [1, 3, 5] }), String);
    assert.doesNotMatch(resumo, /Monte seu devocional/);
    assert.match(resumo, /<b>07:00<\/b> <span>seg, qua e sex · 20 min/);
    assert.match(cartaoAgenda(agenda({ momentos: [] }), String), /Falta pouco/);
});
