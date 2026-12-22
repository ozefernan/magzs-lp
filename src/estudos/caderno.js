// Tela de estudo do tipo "caderno" (ex.: caderno de anotações do acamp).
// Seções com texto bíblico, tópicos e frases; as marcáveis contam no progresso
// e as perguntas/anotações ficam salvas na conta (estudos.anotacoes).

import { buscarComMemoria, esquecer } from './memoria.js';

let ctx;
const salvando = new Map(); // campo -> timeout
const falhas = new Set(); // slugs cujas anotações não carregaram
const naoSalvos = new Map(); // `slug/campo` -> [slug, campo] que falharam ao salvar
let fecharFalha = null;

function letraDestacada(esc, palavra) {
    return `<span class="o">${esc(palavra[0])}</span>${esc(palavra.slice(1))}`;
}

function bloco(b, slug) {
    const { esc } = ctx;
    switch (b.t) {
        case 'texto':
            return `
            <figure class="c-texto">
                ${b.titulo || b.ref ? `<figcaption>${b.titulo ? esc(b.titulo) : ''}${b.titulo && b.ref ? ' — ' : ''}${b.ref ? `<span>${esc(b.ref)}</span>` : ''}</figcaption>` : ''}
                <p>${esc(b.texto)}</p>
            </figure>`;
        case 'pontos':
            return `<ul class="c-pontos">${b.itens.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
        case 'paragrafos':
            return `<div class="c-paragrafos">${b.itens.map((i) => `<p>${esc(i)}</p>`).join('')}</div>`;
        case 'subtitulo':
            return `<h3 class="c-subtitulo">${letraDestacada(esc, b.texto)}</h3>`;
        case 'h':
            return `<h4 class="c-h"><span>${esc(b.num)}</span>${esc(b.texto)}${b.ref ? ` <small>${esc(b.ref)}</small>` : ''}</h4>`;
        case 'frase':
            return `
            <blockquote class="c-frase">
                <p>${esc(b.texto)}</p>
                ${b.ref ? `<cite>${esc(b.ref)}</cite>` : ''}
                ${b.extra ? `<p class="c-frase-extra">${esc(b.extra)}</p>` : ''}
            </blockquote>`;
        case 'topicos':
            return `<ol class="c-topicos">${b.itens.map((i, n) => `<li><span>${String(n + 1).padStart(2, '0')}</span>${esc(i)}</li>`).join('')}</ol>`;
        case 'palavra':
            return `
            <div class="c-palavra">
                <p class="c-termo">${esc(b.termo)} <span>${esc(b.original)}</span></p>
                <ul>${b.defs.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
            </div>`;
        case 'perguntas':
            return `
            <div class="c-perguntas">
                ${b.itens.map((q) => campo(slug, q.campo, q.pergunta)).join('')}
                ${b.nota ? `<p class="e-situacao">${esc(b.nota)}</p>` : ''}
            </div>`;
        case 'anotacao':
            return `<div class="c-perguntas">${campo(slug, b.campo, b.rotulo, 8)}<p class="e-situacao">Só você vê. Fica salvo na sua conta.</p></div>`;
        default:
            return '';
    }
}

function campo(slug, nome, rotulo, linhas = 4) {
    const { esc } = ctx;
    return `
    <label class="c-campo">
        <span>${esc(rotulo)}</span>
        <textarea rows="${linhas}" maxlength="10000" data-estudo="${esc(slug)}" data-campo="${esc(nome)}" placeholder="Escreva aqui…" disabled></textarea>
        <small class="c-status" data-status="${esc(nome)}" aria-live="polite"></small>
    </label>`;
}

function secao(s, estudo) {
    const { esc, concluidos } = ctx;
    const lida = concluidos(estudo.slug).has(s.id);
    return `
    <section class="c-secao ${lida ? 'lida' : ''}" id="secao-${esc(s.id)}" aria-labelledby="titulo-${esc(s.id)}">
        <header class="c-secao-topo">
            <span class="c-num" aria-hidden="true">${esc(s.num)}</span>
            <div>
                <h2 class="c-nome" id="titulo-${esc(s.id)}">${esc(s.nome)}</h2>
                <p class="c-tema">${esc(s.tema)}</p>
            </div>
        </header>
        <div class="c-corpo">${s.blocos.map((b) => bloco(b, estudo.slug)).join('')}</div>
        ${s.marcar ? `
        <button type="button" class="btn ${lida ? 'borda' : ''}" data-lida="${esc(s.id)}">
            ${lida ? '✓ Lida · desmarcar' : 'Marcar como lida'}
        </button>` : ''}
    </section>`;
}

function concluiu(estudo) {
    const feitos = ctx.concluidos(estudo.slug);
    const marcaveis = estudo.secoes.filter((s) => s.marcar);
    return marcaveis.length > 0 && marcaveis.every((s) => feitos.has(s.id));
}

function parabens(estudo) {
    const { esc } = ctx;
    return `
    <section class="c-fim" id="fimCaderno" aria-labelledby="tituloFim">
        <span class="c-selo">Concluído</span>
        <h2 class="c-titulo" id="tituloFim" tabindex="-1">Parabéns, você <span class="o">concluiu</span> o caderno!</h2>
        <p>Você leu todas as ministrações de ${esc(estudo.titulo)}. Suas respostas e anotações continuam salvas aqui para você rever quando quiser.</p>
        <div class="acoes">
            <a class="btn" href="#/estudos">Voltar para Estudos</a>
            <button type="button" class="btn borda" id="reverCaderno">Rever do começo</button>
        </div>
    </section>`;
}

export function cardCaderno(estudo, c) {
    ctx = c;
    const { esc, concluidos } = ctx;
    const total = estudo.secoes.filter((s) => s.marcar).length;
    const feitos = concluidos(estudo.slug).size;
    const pct = total ? Math.round((feitos / total) * 100) : 0;
    const fim = concluiu(estudo);
    return `
        <a class="card e-estudo c-card" data-temporada="${esc(estudo.temporada || '')}" href="#/${esc(estudo.slug)}">
            ${estudo.arte ? `<div class="e-capa e-capa-arte" aria-hidden="true"><img src="${esc(estudo.arte)}" alt="" width="900" height="707" loading="lazy"></div>` : ''}
            ${fim ? '<span class="c-selo">Concluído</span>' : ''}
            <span class="rot">${esc(estudo.subtitulo)} · ${total} ministrações</span>
            <h3 class="grande">${esc(estudo.titulo)}</h3>
            <p class="e-sub">${esc(estudo.lema)}</p>
            <p>${esc(estudo.descricao)}</p>
            ${feitos ? `
                <div class="e-barra" role="progressbar" aria-label="Progresso" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
                <p class="e-situacao">${feitos} de ${total} lidas · ${pct}%</p>` : ''}
            <span class="mais">${fim ? 'Rever caderno' : feitos ? 'Continuar' : 'Abrir o caderno'} →</span>
        </a>`;
}

export async function telaCaderno(estudo, c) {
    ctx = c;
    desenhar(estudo);
    if (!ctx.estado.anotacoes[estudo.slug]) await carregar(estudo.slug);
}

const buscarNotas = (slug, { api, estado }) =>
    buscarComMemoria(`notas:${slug}`, () => api.carregarAnotacoes(estado.usuario.id, slug));

/** Busca as anotações quando a pessoa encosta no link do caderno */
export function precarregarCaderno(slug, c) {
    if (!c.estado.anotacoes[slug]) buscarNotas(slug, c).catch(() => {});
}

async function carregar(slug) {
    const { estado } = ctx;
    const anotacoes = estado.anotacoes;
    falhas.delete(slug);
    atualizarCampos(slug);
    let notas;
    try {
        notas = await buscarNotas(slug, ctx);
        esquecer(`notas:${slug}`); // daqui em diante vale o que está em estado.anotacoes
    } catch (erro) {
        console.error(erro);
    }
    // a pessoa saiu da conta durante a espera, ou outra chamada já carregou
    if (estado.anotacoes !== anotacoes || anotacoes[slug]) return;
    if (notas) anotacoes[slug] = notas;
    else falhas.add(slug);
    atualizarCampos(slug);
}

/**
 * Preenche os campos sem redesenhar a tela (a pessoa pode já estar lendo).
 * Ficam bloqueados até as anotações chegarem: digitar num campo vazio
 * salvaria por cima do que já existe na conta.
 */
function atualizarCampos(slug) {
    const { app, estado } = ctx;
    const notas = estado.anotacoes[slug];
    app.querySelectorAll(`textarea[data-estudo="${CSS.escape(slug)}"]`).forEach((el) => {
        const nome = el.dataset.campo;
        el.disabled = !notas;
        if (notas) el.value = notas[nome] ?? '';
        status(nome, notas ? '' : falhas.has(slug) ? 'Não foi possível carregar suas anotações. ' : 'Carregando…');
        if (!falhas.has(slug)) return;
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.className = 'c-recarregar';
        botao.textContent = 'Tentar de novo';
        botao.addEventListener('click', () => carregar(slug));
        app.querySelector(`[data-status="${CSS.escape(nome)}"]`)?.append(botao);
    });
}

function desenhar(estudo) {
    const { app, esc, voltar, concluidos, alternar } = ctx;
    const marcaveis = estudo.secoes.filter((s) => s.marcar);
    const feitos = concluidos(estudo.slug);
    const lidas = marcaveis.filter((s) => feitos.has(s.id)).length;
    const pct = marcaveis.length ? Math.round((lidas / marcaveis.length) * 100) : 0;
    const lema = estudo.lema.split(' • ').map((p) => `<span>${letraDestacada(esc, p)}</span>`).join('<i aria-hidden="true">•</i>');

    app.innerHTML = `
        ${voltar('estudos')}
        <section class="c-hero">
            ${estudo.arte ? `<div class="c-hero-arte"><img class="c-arte" src="${esc(estudo.arte)}" alt="${esc(estudo.titulo)}" width="900" height="707"></div>` : ''}
            <div class="col c-hero-txt">
                <span class="tag">${esc(estudo.subtitulo)}</span>
                <h1 class="c-titulo">Caderno de <span class="o">anotações</span> ministeriais</h1>
                <p class="c-lema">${lema}</p>
            </div>
            <div class="c-hero-ficha">
                <dl class="ficha">
                    ${estudo.ficha.map((f) => `<div><dt>${esc(f.rot)}</dt><dd>${esc(f.valor)}</dd></div>`).join('')}
                </dl>
                <p class="c-aviso">${esc(estudo.aviso)}</p>
            </div>
        </section>

        <section class="c-progresso" aria-label="Progresso">
            <div class="e-barra larga" role="progressbar" aria-label="Ministrações lidas" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
            <p class="e-situacao">${lidas} de ${marcaveis.length} ministrações lidas</p>
        </section>

        <nav class="c-indice" aria-label="Seções do caderno">
            ${estudo.secoes.map((s) => `
            <button type="button" class="${feitos.has(s.id) ? 'lida' : ''}" data-ir="${esc(s.id)}">
                <span class="c-ind-num">${esc(s.num)}</span>
                <b>${esc(s.nome)}</b>
                <span class="c-ind-tema">${esc(s.tema)}</span>
                <i aria-hidden="true">${feitos.has(s.id) ? '✓' : '↓'}</i>
            </button>`).join('')}
        </nav>

        ${estudo.secoes.map((s) => secao(s, estudo)).join('')}
        ${concluiu(estudo) ? parabens(estudo) : ''}`;

    app.querySelectorAll('[data-ir]').forEach((el) =>
        el.addEventListener('click', () =>
            app.querySelector(`#secao-${CSS.escape(el.dataset.ir)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        )
    );
    app.querySelectorAll('[data-lida]').forEach((el) =>
        el.addEventListener('click', () => {
            const antes = concluiu(estudo);
            alternar(estudo, el.dataset.lida, !concluidos(estudo.slug).has(el.dataset.lida), () => desenhar(estudo));
            // marcou a última: leva até os parabéns, no fim da página
            if (!antes && concluiu(estudo)) {
                app.querySelector('#tituloFim').focus({ preventScroll: true });
                app.querySelector('#fimCaderno').scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        })
    );
    app.querySelector('#reverCaderno')?.addEventListener('click', () =>
        app.querySelector('.c-secao').scrollIntoView({ behavior: 'smooth', block: 'start' })
    );
    app.querySelectorAll('textarea[data-campo]').forEach((el) => {
        el.addEventListener('input', () => agendar(estudo.slug, el));
        el.addEventListener('blur', () => salvarJa(estudo.slug, el));
    });
    atualizarCampos(estudo.slug);
}

function status(nome, texto) {
    const el = ctx.app.querySelector(`[data-status="${CSS.escape(nome)}"]`);
    if (el) el.textContent = texto;
}

function agendar(slug, el) {
    const nome = el.dataset.campo;
    ctx.estado.anotacoes[slug][nome] = el.value;
    status(nome, 'Salvando…');
    clearTimeout(salvando.get(nome));
    salvando.set(nome, setTimeout(() => salvarJa(slug, el), 900));
}

async function salvarJa(slug, el) {
    const nome = el.dataset.campo;
    if (!salvando.has(nome)) return;
    clearTimeout(salvando.get(nome));
    salvando.delete(nome);
    await gravar(slug, nome, el.value);
}

async function gravar(slug, nome, texto) {
    const { api, estado, alertaErro } = ctx;
    const { anotacoes } = estado;
    try {
        await api.salvarAnotacao(slug, nome, texto);
        // digitou mais durante o envio: vale o salvamento seguinte
        if (anotacoes[slug][nome] !== texto) return;
        naoSalvos.delete(`${slug}/${nome}`);
        if (!naoSalvos.size) fecharFalha?.();
        status(nome, 'Salvo');
    } catch (erro) {
        // saiu da conta durante o envio
        if (estado.anotacoes !== anotacoes) return;
        naoSalvos.set(`${slug}/${nome}`, [slug, nome]);
        status(nome, 'Não salvo');
        fecharFalha = alertaErro(erro, {
            oque: 'Não foi possível salvar sua anotação.',
            antesDeEntrar: 'Antes, copie o que você escreveu.',
            repetir: () => {
                for (const [estudo, campo] of naoSalvos.values()) {
                    status(campo, 'Salvando…');
                    gravar(estudo, campo, anotacoes[estudo][campo]);
                }
            },
        });
    }
}
