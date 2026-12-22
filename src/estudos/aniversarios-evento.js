// Lembrete semanal dos aniversariantes, para a liderança. Usado no navegador e em
// api/aniversarios.js, por isso não depende do DOM nem do Vite.
// O evento não leva nome nem data de ninguém: há menores no cadastro, e o calendário fica fora
// do controle do site. Assim ele também vale para quem se cadastrar depois.
import { agoraEmSaoPaulo, periodo, SITE, somarDias } from './lembrete-evento.js';

const HORA = '09:00';
const SEGUNDA = 1;

/** Toda segunda às 9h, a partir da próxima que ainda não passou */
export function eventoAniversarios(agora = new Date()) {
    const sp = agoraEmSaoPaulo(agora);
    let data = HORA > sp.hora ? sp.data : somarDias(sp.data, 1);
    while (new Date(`${data}T00:00:00Z`).getUTCDay() !== SEGUNDA) data = somarDias(data, 1);
    const link = `${SITE}#/admin`;
    return {
        uid: 'aniversarios-da-semana@magzs.com.br',
        titulo: 'Aniversariantes da semana • MAG',
        descricao: `Veja quem faz aniversário nesta semana: ${link}`,
        link,
        ...periodo(data, HORA, 15),
        regra: 'RRULE:FREQ=WEEKLY;BYDAY=MO',
    };
}
