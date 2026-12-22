// Evento diário do lembrete e o que todo evento de calendário precisa. Usado no navegador (link do Google Agenda) e em
// api/ (arquivos .ics), por isso não pode depender do DOM nem do Vite.

const FUSO = 'America/Sao_Paulo';
export const SITE = 'https://www.magzs.com.br/estudos/';
const DURACAO_MIN = 15;

export const dois = (n) => String(n).padStart(2, '0');

export const horaValida = (hora) => /^([01]\d|2[0-3]):[0-5]\d$/.test(hora ?? '');

/** "AAAA-MM-DD" + n dias */
export function somarDias(iso, n) {
    const [a, m, d] = iso.split('-').map(Number);
    return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Data e hora de São Paulo neste instante */
export function agoraEmSaoPaulo(agora) {
    const p = Object.fromEntries(
        new Intl.DateTimeFormat('en-CA', {
            timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
        }).formatToParts(agora).map((x) => [x.type, x.value])
    );
    return { data: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}

const compacta = (iso) => iso.replaceAll('-', '');

/** Início e fim no formato do calendário; o fim pode cair no dia seguinte */
export function periodo(data, hora, minutos) {
    const [h, m] = hora.split(':').map(Number);
    const fimMin = h * 60 + m + minutos;
    return {
        inicio: `${compacta(data)}T${dois(h)}${dois(m)}00`,
        fim: `${compacta(somarDias(data, Math.floor(fimMin / 1440)))}T${dois(Math.floor(fimMin / 60) % 24)}${dois(fimMin % 60)}00`,
    };
}

/**
 * Lembrete de um plano com data fixa: do primeiro horário que ainda não passou
 * até o último dia do plano. Retorna null se o plano já acabou ou não tem data.
 */
export function eventoLembrete(estudo, hora, agora = new Date()) {
    if (!estudo?.inicio || !estudo.dias?.length || !horaValida(hora)) return null;
    const ultimo = somarDias(estudo.inicio, estudo.dias.length - 1);
    const sp = agoraEmSaoPaulo(agora);
    const proximo = hora > sp.hora ? sp.data : somarDias(sp.data, 1);
    const primeiro = proximo > estudo.inicio ? proximo : estudo.inicio;
    if (primeiro > ultimo) return null;

    const link = `${SITE}#/${estudo.slug}`;
    return {
        uid: `lembrete-${estudo.slug}@magzs.com.br`,
        titulo: `Leitura do dia • ${estudo.titulo}`,
        descricao: `Abra a leitura de hoje e marque como lida: ${link}`,
        link,
        ...periodo(primeiro, hora, DURACAO_MIN),
        // UNTIL é sempre em UTC: 23h59 do último dia em São Paulo (UTC-3)
        regra: `RRULE:FREQ=DAILY;UNTIL=${compacta(somarDias(ultimo, 1))}T025959Z`,
    };
}

export function linkGoogle(ev) {
    const url = new URL('https://calendar.google.com/calendar/render');
    url.search = new URLSearchParams({
        action: 'TEMPLATE', text: ev.titulo, details: ev.descricao, dates: `${ev.inicio}/${ev.fim}`, ctz: FUSO, recur: ev.regra,
    });
    // %20 em vez de "+": nem todo aplicativo lê "+" como espaço
    return url.href.replaceAll('+', '%20');
}

/** O formato .ics limita cada linha a 75 bytes; a continuação começa com espaço */
function dobrar(linha) {
    const partes = [''];
    let bytes = 0;
    for (const c of linha) {
        const n = new TextEncoder().encode(c).length;
        if (bytes + n > 75) {
            partes.push('');
            bytes = 1;
        }
        partes[partes.length - 1] += c;
        bytes += n;
    }
    return partes.join('\r\n ');
}

const escapar = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');

/** Um evento ou uma lista deles */
export function montarIcs(eventos, agora = new Date()) {
    return [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//MAG Zona Sul//Estudos//PT-BR',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VTIMEZONE',
        `TZID:${FUSO}`,
        'BEGIN:STANDARD',
        'DTSTART:19700101T000000',
        'TZOFFSETFROM:-0300',
        'TZOFFSETTO:-0300',
        'TZNAME:-03',
        'END:STANDARD',
        'END:VTIMEZONE',
        ...[].concat(eventos).flatMap((ev) => [
            'BEGIN:VEVENT',
            `UID:${ev.uid}`,
            `DTSTAMP:${agora.toISOString().replace(/[-:]|\.\d+/g, '')}`,
            `DTSTART;TZID=${FUSO}:${ev.inicio}`,
            `DTEND;TZID=${FUSO}:${ev.fim}`,
            ev.regra,
            `SUMMARY:${escapar(ev.titulo)}`,
            `DESCRIPTION:${escapar(ev.descricao)}`,
            `URL:${ev.link}`,
            'TRANSP:TRANSPARENT',
            'BEGIN:VALARM',
            'ACTION:DISPLAY',
            `DESCRIPTION:${escapar(ev.titulo)}`,
            'TRIGGER:PT0M',
            'END:VALARM',
            'END:VEVENT',
        ]),
        'END:VCALENDAR',
        '',
    ].map(dobrar).join('\r\n');
}
