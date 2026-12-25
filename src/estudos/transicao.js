// Fluidez da área de estudos: transição entre telas, posição da rolagem
// e redesenho no lugar (sem perder foco nem a animação das barras).

import { iniciarTopo } from '../topo.js';

const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
const ESPERA_MAX = 100; // até aqui a troca ainda parece imediata; depois mostra o esqueleto

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Rolagem ----------

// Cada entrada do histórico ganha um número, na ordem em que foi aberta. Ele diz se a
// pessoa está indo ou voltando e guarda onde a rolagem estava naquela tela.
const CHAVE = 'mag-rolagem';
let posicoes = {};
let atual = 0;
let navegadorAnimou = false;
let ultimaRolagem = 0;
let acertarTopo = () => {};
let transicaoAtual = null;
let animandoDesde = Infinity;

function salvarPosicao() {
    posicoes[atual] = window.scrollY;
    try {
        sessionStorage.setItem(CHAVE, JSON.stringify(posicoes));
    } catch {
        // sem sessionStorage a posição só não sobrevive ao F5
    }
}

export function iniciarRolagem() {
    history.scrollRestoration = 'manual';
    if (history.state?.tela == null) {
        // chegou por um link: começa do alto, sem reaproveitar posições de outra visita
        history.replaceState({ tela: 0 }, '');
    } else {
        atual = history.state.tela;
        try {
            posicoes = JSON.parse(sessionStorage.getItem(CHAVE)) ?? {};
        } catch {
            // sem sessionStorage abre no alto
        }
    }
    window.addEventListener('pagehide', salvarPosicao);
    // no iPhone, voltar arrastando a borda já tem animação do navegador
    window.addEventListener('popstate', (e) => { navegadorAnimou = !!e.hasUAVisualTransition; });
}

/** Chamar a cada troca de endereço: { sentido: 'ida' | 'volta' | '', y: rolagem da tela que abre } */
export function novaEntrada() {
    salvarPosicao();
    const conhecida = history.state?.tela;
    if (conhecida == null) {
        // link novo: o que estava "à frente" no histórico deixou de existir
        atual += 1;
        for (const n of Object.keys(posicoes)) if (n >= atual) delete posicoes[n];
        history.replaceState({ tela: atual }, '');
        return { sentido: 'ida', y: 0 };
    }
    const sentido = conhecida < atual ? 'volta' : conhecida > atual ? 'ida' : '';
    atual = conhecida;
    return { sentido, y: posicoes[atual] ?? 0 };
}

export const rolagemInicial = () => posicoes[atual] ?? 0;

// 'instant': o site usa scroll-behavior smooth, que faria a tela nova deslizar até o lugar.
// telaNova: foi para outro endereço, e o topo aparece mesmo que estivesse recolhido
export function rolarPara(y, telaNova = false) {
    window.scrollTo({ top: y, behavior: 'instant' });
    ultimaRolagem = window.scrollY;
    acertarTopo(telaNova);
}

/**
 * O topo some e volta como no site (src/topo.js).
 * No celular a barra sai quando a pessoa rola para baixo e volta quando ela sobe um pouco,
 * chega ao começo ou ao fim da página, ou troca de tela. A rolagem feita por rolarPara não conta.
 */
export function iniciarBarra() {
    acertarTopo = iniciarTopo(document.querySelector('.e-topo'));
    const raiz = document.documentElement;
    let andou = 0; // quanto rolou sem mudar de sentido
    const mostrar = (sim) => raiz.classList.toggle('barra-fora', !sim);
    window.addEventListener('scroll', () => {
        const fim = raiz.scrollHeight - window.innerHeight;
        const y = Math.min(Math.max(0, window.scrollY), fim); // o iPhone passa do limite e volta
        const passo = y - ultimaRolagem;
        ultimaRolagem = y;
        if (!passo) return;
        andou = Math.sign(passo) === Math.sign(andou) ? andou + passo : passo;
        if (y < 40 || fim - y < 40 || andou < -24) mostrar(true);
        else if (andou > 24) mostrar(false);
    }, { passive: true });
    window.addEventListener('hashchange', () => {
        andou = 0;
        mostrar(true);
    });
}

// ---------- Troca de tela ----------

/**
 * Troca a tela com uma transição curta. `desenhar` pode devolver uma promessa quando a tela
 * depende do servidor: se os dados chegam logo, a tela já aparece pronta, sem esqueleto.
 */
export function trocarTela(desenhar, { sentido = '', y = 0, parte = '' } = {}) {
    const raiz = document.documentElement;
    let noAr = false; // a tela já está visível?
    const atualizar = async () => {
        const antes = window.scrollY;
        const pronta = Promise.resolve(desenhar());
        rolarPara(y, !!sentido);
        raiz.style.setProperty('--dy', `${window.scrollY - antes}px`);
        const entrada = atual;
        const hash = location.hash;
        const depois = pronta.then(() => {
            if (entrada !== atual || hash !== location.hash) return;
            if (window.scrollY === 0) rolarPara(y, !!sentido);
            if (noAr) document.querySelectorAll('#app > :not(.a-abas)').forEach(surgir);
        });
        await Promise.race([depois, espera(ESPERA_MAX)]);
        noAr = true;
    };
    const semAnimacao = navegadorAnimou || menosMovimento.matches || !document.startViewTransition;
    navegadorAnimou = false;
    if (semAnimacao) return atualizar();

    raiz.dataset.troca = sentido;
    if (parte) raiz.dataset.parte = parte; // só um pedaço da tela troca: 'abas' ou 'cartao'
    else delete raiz.dataset.parte;
    const transicao = document.startViewTransition(atualizar);
    animandoDesde = Infinity;
    transicao.ready.then(() => {
        if (transicaoAtual === transicao) animandoDesde = performance.now();
    }, () => {}); // outra troca começou antes: esta só não anima
    transicao.finished.catch(() => {}).then(() => {
        if (transicaoAtual !== transicao) return;
        delete raiz.dataset.troca;
        delete raiz.dataset.parte;
    });
    transicaoAtual = transicao;
    return transicao.updateCallbackDone;
}

const CLICAVEIS = 'a, button, input, select, textarea, label, summary';
const ASSENTA = 150; // a partir daqui a tela nova já está praticamente no lugar

/**
 * Durante a animação o navegador não entrega os toques a nada da página, e eles se perdiam.
 * Aqui o toque termina a animação na hora e vale para o que estava embaixo do dedo. No começo só
 * valem a barra e o topo, que ficam parados: o resto ainda está andando.
 */
export function iniciarToques() {
    let toque = null;
    let repetido = false; // o clique do próprio navegador, se vier depois, seria o segundo
    document.addEventListener('pointerdown', (e) => {
        repetido = false;
        const perdido = document.documentElement.dataset.troca != null && !e.target.closest?.(CLICAVEIS);
        toque = perdido && e.isPrimary && e.button === 0
            ? { x: e.clientX, y: e.clientY, assentou: e.timeStamp - animandoDesde > ASSENTA }
            : null;
    }, true);
    document.addEventListener('pointerup', async (e) => {
        const inicio = toque;
        toque = null;
        if (!inicio || Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 10) return;
        repetido = true;
        if (document.documentElement.dataset.troca != null) transicaoAtual.skipTransition();
        await fimDaTroca();
        const alvo = document.elementFromPoint(inicio.x, inicio.y)?.closest(CLICAVEIS);
        if (alvo && (inicio.assentou || alvo.closest('.h-nav, .e-topo'))) alvo.click();
    }, true);
    document.addEventListener('click', (e) => {
        if (!repetido || !e.isTrusted) return;
        repetido = false;
        e.preventDefault();
        e.stopPropagation();
    }, true);
}

/** Espera a animação terminar, inclusive a de outra troca que comece no meio */
export async function fimDaTroca() {
    let vista = null;
    while (transicaoAtual !== vista) {
        vista = transicaoAtual;
        await vista.finished.catch(() => {});
    }
}

function animar(el, quadros, duration) {
    if (el?.animate && !menosMovimento.matches) el.animate(quadros, { duration, easing: 'cubic-bezier(.2, .7, .2, 1)' });
}

const surgir = (el) => animar(el, [{ opacity: 0 }, { opacity: 1 }], 200);

/** Mês do calendário entra pelo lado para onde a pessoa foi (1 = próximo, -1 = anterior) */
export const deslizar = (el, lado) =>
    animar(el, [{ opacity: 0, transform: `translateX(${lado * 24}px)` }, { opacity: 1, transform: 'none' }], 240);

// ---------- Redesenho no lugar ----------

const FOCAVEIS = ['data-marcar', 'data-alternar', 'data-sel', 'data-mes', 'data-lida', 'type'];

/** Redesenha a mesma tela mantendo a rolagem, o foco do teclado e as barras andando do valor antigo. */
export function redesenharNoLugar(app, desenhar) {
    const y = window.scrollY;
    const barras = () => [...app.querySelectorAll('.e-barra span')];
    const larguras = barras().map((b) => b.style.width);
    const foco = document.activeElement;
    const attr = app.contains(foco) && foco.matches(':focus-visible') && FOCAVEIS.find((a) => foco.hasAttribute(a));
    const indice = attr ? [...app.querySelectorAll(`[${attr}]`)].indexOf(foco) : -1;

    desenhar();

    rolarPara(y);
    if (attr) app.querySelectorAll(`[${attr}]`)[indice]?.focus({ preventScroll: true });
    barras().forEach((b, i) => {
        const nova = b.style.width;
        if (larguras[i] == null || larguras[i] === nova) return;
        b.style.transition = 'none';
        b.style.width = larguras[i];
        b.getBoundingClientRect(); // fixa o valor antigo para a transição do CSS partir dele
        b.style.transition = '';
        b.style.width = nova;
    });
}
