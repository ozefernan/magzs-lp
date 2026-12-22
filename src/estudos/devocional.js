// Tela "Meu devocional": a pessoa monta os momentos, escolhe quando e manda para o calendário.
// A agenda fica em estudos.anotacoes (estudo 'devocional', campo 'agenda'), que só o dono lê.
import {
    agendaPadrao, buscaDaAgenda, eventoDevocional, horarios, lerAgenda, MAX_MOMENTOS, MAX_NOME, MINUTOS, problemaDaAgenda, totalMinutos,
} from './devocional-evento.js';
import { linkGoogle } from './lembrete-evento.js';

const SLUG = 'devocional';
const CAMPO = 'agenda';
const ESPERA_SALVAR = 700;
const SUGESTOES = [
    ['Louvor', 5], ['Silêncio', 2], ['Leitura da Bíblia', 10], ['Meditação', 5],
    ['Oração', 5], ['Gratidão', 3], ['Intercessão', 5], ['Anotações', 5],
];
const DIAS = [['Dom', 'domingo'], ['Seg', 'segunda'], ['Ter', 'terça'], ['Qua', 'quarta'], ['Qui', 'quinta'], ['Sex', 'sexta'], ['Sáb', 'sábado']];

export const cardDevocional = () => `
        <section class="card p-convite">
            <div class="col">
                <h2 class="grande">Monte seu devocional</h2>
                <p>Escolha os momentos, como louvor, leitura e oração, e coloque no seu calendário.</p>
            </div>
            <a class="btn borda" href="#/devocional">Montar agenda</a>
        </section>`;

const duracao = (min) => {
    const h = Math.floor(min / 60);
    return [h && `${h}h`, (min % 60 || !h) && `${min % 60} min`].filter(Boolean).join(' ');
};

function quando(dias) {
    if (dias.length === 7) return 'todos os dias';
    if (dias.join() === '1,2,3,4,5') return 'de segunda a sexta';
    if (dias.join() === '0,6') return 'aos sábados e domingos';
    return new Intl.ListFormat('pt-BR').format(dias.map((d) => DIAS[d][1]));
}

const guardada = (notas) => {
    try {
        return lerAgenda(JSON.parse(notas[CAMPO]));
    } catch {
        return null; // ainda não montou
    }
};

export async function telaDevocional(ctx) {
    const { app, estado, api, voltar, setCarregando } = ctx;
    const { anotacoes, usuario } = estado;
    if (!anotacoes[SLUG]) {
        setCarregando(voltar());
        let notas;
        try {
            notas = await api.carregarAnotacoes(usuario.id, SLUG);
        } catch (erro) {
            console.error(erro);
        }
        // saiu da conta durante a espera
        if (estado.anotacoes !== anotacoes) return;
        if (notas) anotacoes[SLUG] ??= notas;
        // foi para outra tela durante a espera
        if (location.hash !== `#/${SLUG}`) return;
        if (!anotacoes[SLUG]) {
            // não abre com a agenda padrão: mexer nela salvaria por cima da que está na conta
            app.innerHTML = `${voltar()}
                <p class="e-aviso erro" role="alert">Não foi possível carregar sua agenda.</p>
                <div class="acoes"><button class="btn" type="button" id="recarregar">Tentar de novo</button></div>`;
            app.querySelector('#recarregar').addEventListener('click', () => telaDevocional(ctx));
            return;
        }
    }
    desenhar(ctx, guardada(anotacoes[SLUG]) ?? agendaPadrao());
}

let relogio = null;
let fila = Promise.resolve(); // um salvamento por vez, para o mais novo ser sempre o último

function salvar(ctx, agenda, avisar) {
    const { estado, api, alertaErro } = ctx;
    const { usuario } = estado;
    const texto = JSON.stringify(agenda);
    estado.anotacoes[SLUG][CAMPO] = texto;
    avisar('Salvando…');
    clearTimeout(relogio);
    relogio = setTimeout(() => {
        fila = fila.then(async () => {
            if (estado.usuario !== usuario) return;
            try {
                await api.salvarAnotacao(SLUG, CAMPO, texto);
                if (estado.anotacoes[SLUG]?.[CAMPO] === texto) avisar('Agenda salva na sua conta.');
            } catch (erro) {
                avisar('Não foi possível salvar. Mude algo para tentar de novo.');
                alertaErro(erro);
            }
        });
    }, ESPERA_SALVAR);
}

function desenhar(ctx, agenda) {
    const { app, esc, voltar } = ctx;
    const ehApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
    const apple = `<a class="btn ${ehApple ? '' : 'borda'} cheio" id="devocionalApple">Calendário do iPhone ou Mac</a>`;
    const google = `<a class="btn ${ehApple ? 'borda' : ''} cheio" id="devocionalGoogle" target="_blank" rel="noopener">Google Agenda</a>`;

    app.innerHTML = `
        ${voltar()}
        <section class="e-topo-pagina col">
            <span class="tag">Agenda</span>
            <h1 class="titulo">Meu <span class="o">devocional</span></h1>
            <p class="lead">Monte os momentos do seu tempo com Deus e coloque no seu calendário.</p>
        </section>
        <div class="d-corpo">
            <section class="card" aria-labelledby="tituloMomentos">
                <div class="d-topo">
                    <h2 class="grande" id="tituloMomentos">Momentos</h2>
                    <span class="d-total"></span>
                </div>
                <ol class="d-lista"></ol>
                <div class="d-adicionar" role="group" aria-labelledby="tituloAdicionar">
                    <p id="tituloAdicionar">Adicionar um momento</p>
                    <div class="d-sugestoes">
                        ${SUGESTOES.map(([nome], i) => `<button type="button" data-adicionar="${i}">+ ${nome}</button>`).join('')}
                        <button type="button" data-adicionar="">+ Outro</button>
                    </div>
                </div>
            </section>
            <section class="card d-quando" aria-labelledby="tituloQuando">
                <h2 class="grande" id="tituloQuando">Quando</h2>
                <label class="e-campo">
                    <span>Começa às</span>
                    <input type="time" id="devocionalHora" value="${agenda.hora}" required>
                </label>
                <div class="e-campo" role="group" aria-label="Dias da semana">
                    <span>Dias da semana</span>
                    <div class="d-dias">
                        ${DIAS.map(([curto, longo], d) => `<label class="p-chip"><input type="checkbox" value="${d}" aria-label="${longo}" ${agenda.dias.includes(d) ? 'checked' : ''}><span aria-hidden="true">${curto}</span></label>`).join('')}
                    </div>
                </div>
                <p class="d-resumo" role="status"></p>
                ${ehApple ? apple + google : google + apple}
                <p class="e-situacao" id="devocionalSalvo" role="status"></p>
                <p class="f-nota">Os momentos vão na descrição do evento. No Google Agenda, confira a repetição e o aviso antes de salvar.</p>
                <p class="f-nota">Mudou a agenda? Apague o evento antigo no calendário e adicione de novo.</p>
            </section>
        </div>`;

    const lista = app.querySelector('.d-lista');
    const resumo = app.querySelector('.d-resumo');
    const salvo = app.querySelector('#devocionalSalvo');
    const links = { apple: app.querySelector('#devocionalApple'), google: app.querySelector('#devocionalGoogle') };
    const avisar = (texto) => { salvo.textContent = texto; };

    const desenharLista = () => {
        const n = agenda.momentos.length;
        lista.innerHTML = agenda.momentos
            .map((m, i) => `
                <li class="d-momento" data-i="${i}">
                    <span class="d-hora"></span>
                    <label class="e-campo d-nome"><span class="e-so-leitor">Nome do momento ${i + 1}</span>
                        <input type="text" value="${esc(m.nome)}" maxlength="${MAX_NOME}" placeholder="Nome do momento" autocomplete="off"></label>
                    <label class="e-campo d-min"><span class="e-so-leitor">Duração do momento ${i + 1}</span>
                        <select>${MINUTOS.map((v) => `<option value="${v}" ${v === m.min ? 'selected' : ''}>${v} min</option>`).join('')}</select></label>
                    <span class="d-acoes">
                        <button type="button" data-mover="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir momento ${i + 1}">↑</button>
                        <button type="button" data-mover="1" ${i === n - 1 ? 'disabled' : ''} aria-label="Descer momento ${i + 1}">↓</button>
                        <button type="button" data-tirar aria-label="Tirar momento ${i + 1}">✕</button>
                    </span>
                </li>`)
            .join('');
        app.querySelectorAll('[data-adicionar]').forEach((b) => { b.disabled = n >= MAX_MOMENTOS; });
    };

    const atualizar = () => {
        const inicios = horarios(agenda);
        lista.querySelectorAll('.d-hora').forEach((el, i) => { el.textContent = inicios[i]; });
        const total = duracao(totalMinutos(agenda));
        app.querySelector('.d-total').textContent = agenda.momentos.length ? total : '';
        const problema = problemaDaAgenda(agenda);
        resumo.innerHTML = problema ? esc(problema) : `<b>${total}</b> a partir das <b>${agenda.hora}</b>, ${quando(agenda.dias)}.`;
        const ev = eventoDevocional(agenda);
        for (const a of Object.values(links)) {
            a.toggleAttribute('aria-disabled', !ev);
            if (!ev) a.removeAttribute('href');
        }
        if (!ev) return;
        links.apple.href = `/api/devocional?${buscaDaAgenda(agenda)}`;
        links.google.href = linkGoogle(ev);
    };
    const mudou = () => {
        atualizar();
        salvar(ctx, agenda, avisar);
    };

    const indice = (el) => Number(el.closest('.d-momento').dataset.i);
    lista.addEventListener('input', (e) => {
        const momento = agenda.momentos[indice(e.target)];
        if (e.target.matches('select')) momento.min = Number(e.target.value);
        else momento.nome = e.target.value;
        mudou();
    });
    lista.addEventListener('click', (e) => {
        const botao = e.target.closest('button');
        if (!botao) return;
        const i = indice(botao);
        const [momento] = agenda.momentos.splice(i, 1);
        const lado = Number(botao.dataset.mover ?? 0);
        if (lado) agenda.momentos.splice(i + lado, 0, momento);
        desenharLista();
        mudou();
        // o foco acompanha o momento movido; ao tirar, vai para o vizinho
        const linha = lista.children[lado ? i + lado : Math.min(i, lista.children.length - 1)];
        const foco = lado
            ? linha.querySelector(`[data-mover="${lado}"]:not(:disabled)`) ?? linha.querySelector('[data-mover]:not(:disabled)')
            : linha?.querySelector('[data-tirar]');
        (foco ?? app.querySelector('[data-adicionar]')).focus({ preventScroll: true });
    });
    app.querySelector('.d-sugestoes').addEventListener('click', (e) => {
        const botao = e.target.closest('button');
        if (!botao || agenda.momentos.length >= MAX_MOMENTOS) return;
        const [nome, min] = SUGESTOES[botao.dataset.adicionar] ?? ['', 5];
        agenda.momentos.push({ nome, min });
        desenharLista();
        mudou();
        if (!nome) lista.lastElementChild.querySelector('input').focus();
    });
    app.querySelector('#devocionalHora').addEventListener('input', (e) => {
        agenda.hora = e.target.value;
        mudou();
    });
    app.querySelector('.d-dias').addEventListener('change', () => {
        agenda.dias = [...app.querySelectorAll('.d-dias input:checked')].map((el) => Number(el.value));
        mudou();
    });

    desenharLista();
    atualizar();
}
