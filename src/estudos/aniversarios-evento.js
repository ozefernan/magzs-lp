// Lembrete no dia do aniversário, todo ano, para o calendário da liderança. Usado no navegador
// e em api/aniversarios.js, por isso não depende do DOM nem do Vite.
// Há menores no cadastro e o calendário fica fora do site: vai só o primeiro nome, o GCEM, o dia
// e o mês. Nunca o sobrenome, a idade ou o ano de nascimento.
import { agoraEmSaoPaulo, periodo, SITE } from './lembrete-evento.js';

const HORA = '09:00';
const MAX_TEXTO = 40;
export const MAX_PESSOAS = 300;

/** Cadastro → "12-22|Ana|Teens", o que vai no endereço do calendário */
export function resumoPessoa({ nome, nascimento, celula }) {
    const limpo = (s) => (s || '').replaceAll('|', ' ').trim().slice(0, MAX_TEXTO);
    return [nascimento.slice(5), limpo(nome.trim().split(/\s+/)[0]), limpo(celula)].join('|');
}

export const enderecoCalendario = (pessoas) =>
    `/api/aniversarios?${new URLSearchParams(pessoas.map((p) => ['p', resumoPessoa(p)]))}`;

/** "12-22|Ana|Teens" → { dia: "12-22", nome, gcem }; null se vier algo fora do esperado */
function lerPessoa(texto) {
    const partes = texto.replace(/\p{Cc}/gu, ' ').split('|');
    const [dia, nome, gcem] = partes;
    // 2028 é bissexto: aceita 29/02
    const data = new Date(`2028-${dia}T00:00:00Z`);
    if (partes.length !== 3 || !nome.trim() || nome.length > MAX_TEXTO || gcem.length > MAX_TEXTO) return null;
    if (!/^\d\d-\d\d$/.test(dia) || Number.isNaN(+data) || data.toISOString().slice(5, 10) !== dia) return null;
    return { dia, nome, gcem };
}

function evento({ dia, nome, gcem }, repetido, agora) {
    const sp = agoraEmSaoPaulo(agora);
    const bissexto = dia === '02-29';
    // no ano comum, 29/02 vira 28/02, como na lista do site
    const noAno = (ano) => (bissexto && new Date(Date.UTC(ano, 1, 29)).getUTCMonth() !== 1 ? `${ano}-02-28` : `${ano}-${dia}`);
    const ano = Number(sp.data.slice(0, 4));
    const jaPassou = `${noAno(ano)} ${HORA}` <= `${sp.data} ${sp.hora}`;
    const link = `${SITE}#/admin`;
    return {
        // sempre o mesmo para a mesma pessoa: adicionar de novo não deve duplicar
        uid: `aniversario-${encodeURIComponent([dia, nome, gcem, repetido].filter(Boolean).join('-').replaceAll(' ', '-'))}@magzs.com.br`,
        titulo: `Aniversário de ${nome}${gcem ? ` (${gcem})` : ''} • MAG`,
        descricao: `Ver os aniversariantes: ${link}`,
        link,
        ...periodo(noAno(jaPassou ? ano + 1 : ano), HORA, 15),
        regra: `RRULE:FREQ=YEARLY${bissexto ? ';BYMONTH=2;BYMONTHDAY=-1' : ''}`,
    };
}

/** Um evento por pessoa; null se a lista estiver vazia, grande demais ou com algum item inválido */
export function eventosAniversario(resumos, agora = new Date()) {
    const pessoas = resumos.map(lerPessoa);
    if (!pessoas.length || pessoas.length > MAX_PESSOAS || pessoas.includes(null)) return null;
    // duas pessoas com o mesmo primeiro nome, GCEM e dia continuam sendo dois eventos
    const vistos = new Map();
    return pessoas.map((p, i) => {
        const n = vistos.get(resumos[i]) ?? 0;
        vistos.set(resumos[i], n + 1);
        return evento(p, n, agora);
    });
}
