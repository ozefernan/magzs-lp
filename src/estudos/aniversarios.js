// Aniversariantes para a liderança, na tela "Integrantes".
// Só entra quem o banco já deixa a pessoa ver (aceite no cadastro e GCEM liberado).
import { apontarCalendario, botoesCalendario } from './calendario.js';
import { eventoAniversarios } from './aniversarios-evento.js';
import { linkGoogle } from './lembrete-evento.js';

const DIA_MS = 86400000;
const DIAS_LISTA = 30;

/** Aniversário no ano pedido; quem nasceu em 29/02 comemora em 28/02 nos anos comuns */
function aniversarioEm(ano, mes, dia) {
    const data = new Date(ano, mes - 1, dia);
    return data.getMonth() === mes - 1 ? data : new Date(ano, mes, 0);
}

/** Quem faz aniversário de hoje até daqui a `ate` dias: [{ pessoa, data, faltam, anos }], do mais perto ao mais longe */
export function proximosAniversarios(pessoas, ate, agora = new Date()) {
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    return pessoas
        .filter((p) => p.nascimento)
        .map((pessoa) => {
            const [ano, mes, dia] = pessoa.nascimento.split('-').map(Number);
            let data = aniversarioEm(hoje.getFullYear(), mes, dia);
            if (data < hoje) data = aniversarioEm(hoje.getFullYear() + 1, mes, dia);
            return { pessoa, data, faltam: Math.round((data - hoje) / DIA_MS), anos: data.getFullYear() - ano };
        })
        .filter((a) => a.faltam <= ate && a.anos > 0)
        .sort((a, b) => a.faltam - b.faltam || a.pessoa.nome.localeCompare(b.pessoa.nome, 'pt-BR'));
}

const formatoSemana = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' });
const formatoMes = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const quando = ({ faltam, data }) => (faltam === 0 ? 'Hoje' : faltam === 1 ? 'Amanhã' : formatoSemana.format(data));

/** Um card por dia, com todos os aniversariantes daquele dia */
function cardDia(doDia, esc) {
    const { data, faltam } = doDia[0];
    return `
        <li class="${faltam === 0 ? 'hoje' : ''}">
            <span class="n-data"><b>${data.getDate()}</b> ${formatoMes.format(data).replace('.', '')}</span>
            <div class="n-dia">
                <span class="n-quando">${quando(doDia[0])}</span>
                <ul>${doDia.map(({ pessoa, anos }) => `
                    <li><b>${esc(pessoa.nome)}</b> <small>${[`Faz ${anos} ${anos === 1 ? 'ano' : 'anos'}`, esc(pessoa.celula)].filter(Boolean).join(' · ')}</small></li>`).join('')}
                </ul>
            </div>
        </li>`;
}

function lista(aniversarios, esc) {
    const dias = new Map();
    for (const a of aniversarios) dias.set(a.faltam, [...(dias.get(a.faltam) ?? []), a]);
    return `<ul class="n-lista">${[...dias.values()].map((doDia) => cardDia(doDia, esc)).join('')}</ul>`;
}

/** A própria pessoa não precisa ser avisada do aniversário dela */
const outros = (pessoas, usuario) => pessoas.filter((p) => p.user_id !== usuario.id);

/** Lista dos próximos 30 dias, com o lembrete semanal (tela Integrantes) */
export function secaoAniversarios(pessoas, { esc, estado }) {
    const proximos = proximosAniversarios(outros(pessoas, estado.usuario), DIAS_LISTA);
    return `
        <section class="card n-card" id="aniversarios" aria-labelledby="tituloAniversarios">
            <h2 class="grande" id="tituloAniversarios">Próximos aniversários</h2>
            ${proximos.length ? lista(proximos, esc) : `<p>Ninguém faz aniversário nos próximos ${DIAS_LISTA} dias.</p>`}
            <div class="n-lembrete">
                <p>Receba um lembrete no seu calendário toda segunda, às 9h, para ver os aniversariantes da semana.</p>
                <div class="k-botoes">${botoesCalendario()}</div>
            </div>
        </section>`;
}

export const ligarLembreteAniversarios = (raiz) =>
    apontarCalendario(raiz.querySelector('#aniversarios'), { ics: '/api/aniversarios', google: linkGoogle(eventoAniversarios()) });
