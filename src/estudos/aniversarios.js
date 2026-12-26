// Aniversariantes para a liderança, na tela "Integrantes".
// Só entra quem o banco já deixa a pessoa ver (aceite no cadastro e GCEM liberado).
import { ehApple } from './calendario.js';
import { enderecoCalendario, eventosAniversario, resumoPessoa } from './aniversarios-evento.js';
import { linkGoogle } from './lembrete-evento.js';

const DIA_MS = 86400000;
const DIAS_LISTA = 30;
const CURTA = 3; // no celular, dias à vista antes do "Ver todos", quando a tela pede a lista curta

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

const SINO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0"/></svg>';

/** Sino que leva uma pessoa só para o calendário do aparelho */
function sino(pessoa, esc) {
    const href = ehApple() ? enderecoCalendario([pessoa]) : linkGoogle(eventosAniversario([resumoPessoa(pessoa)])[0]);
    const rotulo = `Adicionar o aniversário de ${pessoa.nome} ao calendário`;
    return `<a class="n-sino" href="${esc(href)}" ${ehApple() ? '' : 'target="_blank" rel="noopener"'} aria-label="${esc(rotulo)}" title="Adicionar ao calendário">${SINO}</a>`;
}

/** Um card por dia, com todos os aniversariantes daquele dia */
function cardDia(doDia, esc) {
    const { data, faltam } = doDia[0];
    return `
        <li class="${faltam === 0 ? 'hoje' : ''}">
            <span class="n-data"><b>${data.getDate()}</b> ${formatoMes.format(data).replace('.', '')}</span>
            <div class="n-dia">
                <span class="n-quando">${quando(doDia[0])}</span>
                <ul>${doDia.map(({ pessoa, anos }) => `
                    <li><span><b>${esc(pessoa.nome)}</b> <small>${[`Faz ${anos} ${anos === 1 ? 'ano' : 'anos'}`, esc(pessoa.celula)].filter(Boolean).join(' · ')}</small></span>${sino(pessoa, esc)}</li>`).join('')}
                </ul>
            </div>
        </li>`;
}

function lista(aniversarios, esc, curta) {
    const dias = new Map();
    for (const a of aniversarios) dias.set(a.faltam, [...(dias.get(a.faltam) ?? []), a]);
    const encurtar = curta && dias.size > CURTA;
    return `<ul class="n-lista ${encurtar ? 'curta' : ''}">${[...dias.values()].map((doDia) => cardDia(doDia, esc)).join('')}</ul>
            ${encurtar ? `<button class="m-todos" type="button" data-ver-aniversarios>Ver todos (${aniversarios.length})</button>` : ''}`;
}

/** A própria pessoa não precisa ser avisada do aniversário dela */
const outros = (pessoas, usuario) => pessoas.filter((p) => p.user_id !== usuario.id);

/** Lista dos próximos 30 dias, e o calendário com o aniversário de todos. curta: no celular, começa só com os primeiros */
export function secaoAniversarios(pessoas, { esc, estado }, curta = false) {
    const galera = outros(pessoas, estado.usuario).filter((p) => p.nascimento);
    const proximos = proximosAniversarios(galera, DIAS_LISTA);
    return `
        <section class="card n-card" id="aniversarios" aria-labelledby="tituloAniversarios">
            <h2 class="grande" id="tituloAniversarios">Próximos aniversários</h2>
            ${proximos.length ? lista(proximos, esc, curta) : `<p>Ninguém faz aniversário nos próximos ${DIAS_LISTA} dias.</p>`}
            ${galera.length ? `
            <div class="n-lembrete">
                <div class="n-explica">
                    <p>Receba um aviso no seu calendário às 9h do dia de cada aniversário, todo ano. ${proximos.length ? 'Use o sino para uma pessoa só ou adicione todas de uma vez.' : ''}</p>
                    <p class="f-nota">Vai só o primeiro nome e o GCEM. Quem se cadastrar depois não entra sozinho: volte aqui e adicione de novo.</p>
                </div>
                <a class="btn" href="${esc(enderecoCalendario(galera))}">Adicionar todos ao calendário</a>
                ${ehApple() ? '' : '<p class="f-nota n-inteiro">No Android ou no computador, abra o arquivo baixado com o seu calendário. Se não abrir, use o sino de cada pessoa.</p>'}
            </div>` : ''}
        </section>`;
}

/** "Ver todos" da lista curta: mostra o resto e leva o foco para o primeiro que apareceu */
export function ligarVerAniversarios(app) {
    const botao = app.querySelector('[data-ver-aniversarios]');
    botao?.addEventListener('click', () => {
        const lista = app.querySelector('.n-lista');
        lista.classList.remove('curta');
        botao.remove();
        lista.children[CURTA].querySelector('a').focus({ preventScroll: true });
    });
}
