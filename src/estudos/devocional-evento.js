// Agenda do devocional: os momentos, os horários e o evento do calendário.
// Usado no navegador e em api/devocional.js, por isso não depende do DOM nem do Vite.
import { agoraEmSaoPaulo, dois, horaValida, periodo, SITE, somarDias } from './lembrete-evento.js';

export const MAX_MOMENTOS = 10;
export const MAX_NOME = 40;
export const MINUTOS = [1, 2, 3, 5, 10, 15, 20, 25, 30, 45, 60];

/** Agenda de quem ainda não montou a sua. dias: 0 = domingo … 6 = sábado */
export const agendaPadrao = () => ({
    hora: '07:00',
    dias: [0, 1, 2, 3, 4, 5, 6],
    momentos: [
        { nome: 'Louvor', min: 5 },
        { nome: 'Leitura da Bíblia', min: 10 },
        { nome: 'Oração', min: 5 },
    ],
});

const SIGLAS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/** O que falta para a agenda virar evento, ou null se está tudo certo */
export function problemaDaAgenda({ hora, dias, momentos }) {
    if (!momentos.length) return 'Adicione pelo menos um momento.';
    if (momentos.some((m) => !m.nome.trim())) return 'Dê um nome para cada momento.';
    if (!dias.length) return 'Escolha pelo menos um dia da semana.';
    if (!horaValida(hora)) return 'Escolha o horário de início.';
    return null;
}

/** Confere dados que vêm de fora (banco ou endereço); null se não formam uma agenda */
export function lerAgenda(a) {
    if (!a || !Array.isArray(a.dias) || !Array.isArray(a.momentos) || a.momentos.length > MAX_MOMENTOS) return null;
    if (typeof a.hora !== 'string' || (a.hora && !horaValida(a.hora))) return null;
    if (!a.dias.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) return null;
    if (!a.momentos.every((m) => typeof m?.nome === 'string' && MINUTOS.includes(m.min))) return null;
    return {
        hora: a.hora,
        dias: [...new Set(a.dias)].sort(),
        momentos: a.momentos.map((m) => ({ nome: m.nome.replace(/\p{Cc}/gu, ' ').slice(0, MAX_NOME), min: m.min })),
    };
}

export const totalMinutos = (agenda) => agenda.momentos.reduce((t, m) => t + m.min, 0);

/** "HH:MM" em que cada momento começa */
export function horarios({ hora, momentos }) {
    if (!horaValida(hora)) return momentos.map(() => '--:--');
    const [h, m] = hora.split(':').map(Number);
    let t = h * 60 + m;
    return momentos.map(({ min }) => {
        const inicio = `${dois(Math.floor(t / 60) % 24)}:${dois(t % 60)}`;
        t += min;
        return inicio;
    });
}

export function buscaDaAgenda({ hora, dias, momentos }) {
    const p = new URLSearchParams({ hora, dias: dias.join(',') });
    for (const m of momentos) p.append('m', `${m.min}|${m.nome.trim()}`);
    return p.toString();
}

export function agendaDaBusca(p) {
    return lerAgenda({
        hora: p.get('hora') ?? '',
        dias: (p.get('dias') ?? '').split(',').filter(Boolean).map(Number),
        momentos: p.getAll('m').map((m) => {
            const i = m.indexOf('|');
            return { min: Number(m.slice(0, i)), nome: m.slice(i + 1) };
        }),
    });
}

/** Número curto e sempre igual para a mesma agenda (FNV-1a) */
function resumo(texto) {
    let h = 0x811c9dc5;
    for (const c of texto) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
    return h.toString(36);
}

/** Um evento só, que repete nos dias escolhidos e leva o roteiro na descrição */
export function eventoDevocional(agenda, agora = new Date()) {
    if (!agenda || problemaDaAgenda(agenda)) return null;
    const { hora, dias, momentos } = agenda;
    const sp = agoraEmSaoPaulo(agora);
    // o primeiro dia precisa ser um dos escolhidos: o calendário sempre mostra a data inicial
    let data = hora > sp.hora ? sp.data : somarDias(sp.data, 1);
    while (!dias.includes(new Date(`${data}T00:00:00Z`).getUTCDay())) data = somarDias(data, 1);

    const inicios = horarios(agenda);
    const link = `${SITE}#/devocional`;
    return {
        // agenda diferente é outro evento: com o mesmo uid, o calendário poderia ignorar a mudança
        uid: `devocional-${resumo(buscaDaAgenda(agenda))}@magzs.com.br`,
        titulo: 'Meu devocional',
        descricao: `${momentos.map((m, i) => `${inicios[i]} ${m.nome.trim()} (${m.min} min)`).join('\n')}\n\nMinha agenda: ${link}`,
        link,
        ...periodo(data, hora, totalMinutos(agenda)),
        regra: dias.length === 7 ? 'RRULE:FREQ=DAILY' : `RRULE:FREQ=WEEKLY;BYDAY=${dias.map((d) => SIGLAS[d]).join(',')}`,
    };
}
