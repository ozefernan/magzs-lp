// Sequência de dias do plano. Conta o dia do plano lido, não a data em que a
// pessoa marcou: por isso ler o que ficou para trás emenda a sequência de novo.
import { totalItens } from './conteudo/index.js';
import { botaoLembrete } from './lembrete.js';

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const contarDias = (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

/** Até quantos dias perdidos vale convidar a recuperar; acima disso, só desanima */
export const MAX_RECUPERAR = 7;

/**
 * feitos: Set com os dias lidos (texto); hoje: dia do plano (0 = não começou).
 * dias: seguidos até hoje (ou até ontem, se hoje ainda não leu).
 * faltam: dias perdidos logo antes da sequência, do mais antigo ao mais novo.
 * recuperada: quantos dias seguidos ela terá ao ler os que faltam.
 */
export function calcularSequencia(feitos, hoje) {
    const lido = (n) => feitos.has(String(n));
    const leuHoje = hoje > 0 && lido(hoje);
    let n = leuHoje ? hoje : hoje - 1;
    let dias = 0;
    for (; n >= 1 && lido(n); n -= 1) dias += 1;
    const faltam = [];
    for (; n >= 1 && !lido(n); n -= 1) faltam.unshift(n);
    let antes = 0;
    for (; n >= 1 && lido(n); n -= 1) antes += 1;
    return { dias, leuHoje, faltam, antes, recuperada: dias + faltam.length + antes };
}

/** Os 7 dias mostrados no painel: a primeira semana do plano ou os últimos 7 dias */
export function semanaDe(hoje) {
    const primeiro = Math.max(1, hoje - 6);
    return Array.from({ length: 7 }, (_, i) => primeiro + i);
}

/** Sequência de dias, a semana em bolinhas e um convite leve para recuperar o que faltou */
export function cartaoSequencia(plano, { diaDeHoje, dataDoDia, concluidos, leituras, rotuloData }) {
    const hoje = diaDeHoje(plano);
    if (hoje === 0) {
        return `
            <section class="card e-seq p-seq p-seq-antes" aria-label="Lembrete">
                <h2 class="grande">Não perca o começo</h2>
                <p>O plano começa em ${rotuloData(dataDoDia(plano, 1))}. Deixe o lembrete pronto.</p>
                <div class="acoes">${botaoLembrete(plano)}</div>
            </section>`;
    }
    const feitos = concluidos(plano.slug);
    const seq = calcularSequencia(feitos, hoje);
    const semana = semanaDe(hoje)
        .filter((n) => n <= totalItens(plano))
        .map((n) => {
            const lido = feitos.has(String(n));
            const data = dataDoDia(plano, n);
            const cls = [lido && 'lido', n === hoje && 'hoje', !lido && n < hoje && 'perdido'].filter(Boolean).join(' ');
            const situacao = lido ? 'lido' : n < hoje ? 'não lido' : n === hoje ? 'hoje, ainda não lido' : 'ainda não chegou';
            return `
                    <li class="${cls}">
                        <span aria-hidden="true">${data ? SEMANA[data.getDay()] : n}</span><i aria-hidden="true"></i>
                        <span class="e-so-leitor">Dia ${n}: ${situacao}</span>
                    </li>`;
        })
        .join('');
    const recuperar = seq.faltam.length > 0 && seq.faltam.length <= MAX_RECUPERAR ? plano.dias[seq.faltam[0] - 1] : null;
    return `
            <section class="card e-seq p-seq" aria-label="Sua sequência">
                <p class="e-seq-num"><strong>${seq.dias}</strong> <span>${seq.dias === 1 ? 'dia seguido' : 'dias seguidos'}</span></p>
                <ul class="e-seq-semana">${semana}
                </ul>
                <p>${textoSequencia(seq, recuperar, leituras)}</p>
                <div class="acoes e-seq-acoes">
                    ${recuperar ? `<button class="e-link-hoje e-seq-recuperar" type="button" data-marcar="${recuperar.dia}">Já li ${leituras(recuperar)}</button>` : ''}
                    ${botaoLembrete(plano)}
                </div>
            </section>`;
}

function textoSequencia(seq, recuperar, leituras) {
    const n = seq.faltam.length;
    if (recuperar) {
        const falta = n === 1 ? 'Ficou 1 leitura para trás' : `Ficaram ${n} leituras para trás`;
        const ganho = seq.antes ? `voltar a ${contarDias(seq.recuperada)} seguidos` : 'ficar em dia';
        return `${falta}. ${n === 1 ? 'Leia' : `Leia ${n === 2 ? 'as duas' : 'todas'}, começando por`} <b>${leituras(recuperar)}</b> (dia ${recuperar.dia})${n === 1 ? '' : ','} para ${ganho}.`;
    }
    if (n) return 'Tudo bem! Siga pela leitura de hoje. As que ficaram para trás continuam no calendário do plano.';
    if (seq.leuHoje) return 'Leitura de hoje feita. Amanhã tem mais!';
    return seq.dias ? `Leia hoje para chegar a ${contarDias(seq.dias + 1)} seguidos.` : 'Leia hoje para começar sua sequência.';
}
