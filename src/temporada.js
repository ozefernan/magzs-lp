/**
 * Temporada do ano: aba lateral que, ao passar o mouse (ou tocar), cobre a tela
 * com o tema da temporada, uma barra de progresso do ano e uma árvore que cresce
 * acompanhando as estações.
 *
 * O ano tem 3 temporadas: T1 jan–jun (Semear), T2 julho (Abrigo), T3 ago–dez (Colher).
 * Para ver outra temporada sem esperar a data: ?temporada=semear | inverno | colher
 */
import gsap from 'gsap';
import './styles/temporada.css';

// Textos e cores de cada temporada. "meses" = [primeiro, último], de 1 a 12.
const TEMPORADAS = [
    {
        id: 'semear', t: 'T1', meses: [1, 6], estacao: 'Plantio', verbo: 'semear', periodo: 'Janeiro a junho',
        cores: { l1: '#8b3dff', l2: '#4b1fd1', l3: '#c27bff', destaque: '#d4ff3d', folha: '#d4ff3d' },
        // cores do site inteiro nessa temporada (null = base violeta)
        site: null,
        texto: 'O começo do ano é tempo de plantar. Volta às aulas, gente nova chegando e um monte de sementes pra cuidar: amizades, constância nos encontros e tempo com Deus.',
        itens: [['Foco', 'Chegar junto, receber quem é novo e firmar o compromisso com o MAG.'], ['Na prática', 'Encontros no 1º e 3º sábado, GCEM nas semanas do meio.']],
        versiculo: ['“Semeie a sua semente pela manhã, e à tarde não descanse as mãos.”', 'Eclesiastes 11:6'],
    },
    {
        id: 'inverno', t: 'T2', meses: [7, 7], estacao: 'Inverno', verbo: 'esperar', periodo: 'Julho',
        cores: { l1: '#3d8bff', l2: '#1f3fd1', l3: '#9fdcff', destaque: '#a9d8ff', folha: '#a9d8ff' },
        site: { 'luz-1': '#3d8bff', 'luz-2': '#1f3fd1', 'luz-3': '#9fdcff', destaque: '#a9d8ff', botao: '#3d8bff', 'no-botao': '#ffffff', foco: '#a9d8ff', acento: '#e8f6ff', 'fundo-hub': '#06142e' },
        texto: 'Julho é pausa. Férias, frio e tempo pra ficar perto: intensivos, missões e a fogueira com a galera. A raiz cresce quando ninguém está vendo.',
        itens: [['Foco', 'Descansar, se aprofundar e servir nas férias.'], ['Na prática', 'Programações especiais de férias, avisadas no Instagram.']],
        versiculo: ['“Aquele que habita no abrigo do Altíssimo descansará à sombra do Todo-poderoso.”', 'Salmos 91:1'],
    },
    {
        id: 'colher', t: 'T3', meses: [8, 12], estacao: 'Colheita', verbo: 'colher', periodo: 'Agosto a dezembro',
        cores: { l1: '#ff7a1a', l2: '#c9361a', l3: '#ffc45c', destaque: '#ffc07a', folha: '#ffb35c' },
        site: { 'luz-1': '#ff7a1a', 'luz-2': '#c9361a', 'luz-3': '#ffc45c', destaque: '#ffc07a', botao: '#ff7a1a', 'no-botao': '#09090b', foco: '#ffc45c', acento: '#ffe08a', 'fundo-hub': '#2a0f06' },
        texto: 'O fim do ano é tempo de ver o fruto do que foi plantado. Tudo caminha para o Acamp, onde a gente celebra a colheita juntos.',
        itens: [['Foco', 'Dar fruto, levar alguém junto e se preparar pro Acamp.'], ['Na prática', 'Rumo ao Acamp do MAG, em dezembro.']],
        versiculo: ['“Não nos cansemos de fazer o bem, pois no tempo próprio colheremos, se não desanimarmos.”', 'Gálatas 6:9'],
    },
];

const DIA = 86400000;
// Ano em que as temporadas começam. Antes disso, a tela mostra a T1 como "em breve".
const ESTREIA = 2027;
const BROTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 22V11"/><path d="M12 15c-4 0-6.5-2.5-7-6.5 4 0 6.5 2.5 7 6.5z"/><path d="M12 11c.4-4 3-6.6 7-7-.4 4-3 6.6-7 7z"/></svg>';
const FLOCO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M9 4l3 2 3-2M9 20l3-2 3 2"/></svg>';
const SOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 18a7 7 0 0 1 14 0"/><path d="M12 4v3M5.6 8.6l2 2M18.4 8.6l-2 2M2 18h20"/></svg>';
const ICONE = { semear: BROTO, inverno: FLOCO, colher: SOL };

/** Hoje no relógio de São Paulo (UTC-3), como data UTC "de calendário". */
function hojeSP() {
    const sp = new Date(Date.now() - 3 * 3600000);
    return new Date(Date.UTC(sp.getUTCFullYear(), sp.getUTCMonth(), sp.getUTCDate()));
}

function temporadaDe(data) {
    const forcada = new URLSearchParams(location.search).get('temporada');
    const porId = TEMPORADAS.find((t) => t.id === forcada);
    if (porId) {
        // mostra a temporada pedida como se estivesse no meio dela
        const ano = data.getUTCFullYear();
        const meio = new Date(Date.UTC(ano, porId.meses[0] - 1, 1) + (Date.UTC(ano, porId.meses[1], 1) - Date.UTC(ano, porId.meses[0] - 1, 1)) * 0.4);
        // se essa temporada já passou neste ano, mostra a do ano que vem
        if (Date.UTC(ano, porId.meses[1], 1) <= data.getTime()) meio.setUTCFullYear(ano + 1);
        return { t: porId, data: meio };
    }
    // antes de 2027 começar, mostra a T1 de 2027 como "em breve"
    if (data.getTime() < Date.UTC(ESTREIA, 0, 1)) return { t: TEMPORADAS[0], data: new Date(Date.UTC(ESTREIA, 0, 1)), emBreve: Date.UTC(ESTREIA, 0, 1) - data.getTime() };
    const mes = data.getUTCMonth() + 1;
    return { t: TEMPORADAS.find((t) => mes >= t.meses[0] && mes <= t.meses[1]), data };
}

/** Quanto do ano (0–1) e da temporada já passou. */
function progresso(t, data) {
    const ano = data.getUTCFullYear();
    const iniAno = Date.UTC(ano, 0, 1);
    const fimAno = Date.UTC(ano + 1, 0, 1);
    const ini = Date.UTC(ano, t.meses[0] - 1, 1);
    const fim = Date.UTC(ano, t.meses[1], 1);
    const agora = data.getTime() + DIA / 2;
    return {
        ano: (agora - iniAno) / (fimAno - iniAno),
        temporada: Math.min(1, Math.max(0, (agora - ini) / (fim - ini))),
        faltam: Math.max(0, Math.ceil((fim - agora) / DIA)),
        segmentos: TEMPORADAS.map((s) => (Date.UTC(ano, s.meses[1], 1) - Date.UTC(ano, s.meses[0] - 1, 1)) / (fimAno - iniAno)),
        anoNum: ano,
    };
}

// ---------- Árvore ----------
// Galhos: [x1, y1, x2, y2, a partir de que ponto do ano aparece]
const GALHOS = [
    [200, 330, 120, 250, 0.07], [200, 300, 285, 225, 0.1], [200, 260, 135, 175, 0.14],
    [200, 235, 270, 160, 0.17], [200, 205, 165, 120, 0.21], [200, 195, 240, 112, 0.24],
];
// Folhas e frutos ficam perto da ponta dos galhos e do topo
const COPA = [
    [120, 250], [104, 236], [132, 232], [285, 225], [300, 210], [270, 212], [135, 175], [118, 162], [150, 160],
    [270, 160], [288, 148], [256, 146], [165, 120], [150, 108], [180, 104], [240, 112], [256, 100], [226, 98],
    [200, 92], [212, 80], [188, 82], [200, 140], [176, 196], [228, 186],
];

// Partículas que o vento leva, conforme a estação
function particulas(id) {
    const n = (i, m) => { const x = Math.sin(i * 12.9898) * 43758.5453; return (x - Math.floor(x)) * m; }; // "aleatório" fixo
    if (id === 'semear') {
        // sementes/pólen subindo com a brisa
        return Array.from({ length: 16 }, (_, i) => `<circle class="arv-p semente" cx="${40 + n(i + 1, 320)}" cy="${300 + n(i + 7, 110)}" r="${1.6 + (i % 3) * 0.8}" style="--d:${(6 + n(i + 3, 5)).toFixed(1)}s;--a:-${n(i + 5, 8).toFixed(1)}s"/>`).join('');
    }
    if (id === 'inverno') {
        // neve que cai na diagonal com o vento
        return Array.from({ length: 40 }, (_, i) => `<circle class="arv-p floco" cx="${n(i + 1, 420)}" cy="${-20 - n(i + 2, 60)}" r="${1.4 + (i % 3) * 0.9}" style="--d:${(5 + n(i + 3, 6)).toFixed(1)}s;--a:-${n(i + 4, 10).toFixed(1)}s"/>`).join('');
    }
    // folhas soltando da copa e caindo rodando
    return Array.from({ length: 12 }, (_, i) => `<ellipse class="arv-p folha-cai" cx="${110 + n(i + 1, 200)}" cy="${90 + n(i + 2, 160)}" rx="9" ry="5" style="--d:${(6 + n(i + 3, 5)).toFixed(1)}s;--a:-${n(i + 4, 10).toFixed(1)}s"/>`).join('');
}

function svgArvore(id) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 400 440');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `
        <g class="arv-vento">
            <path d="M-40 150 C 40 130, 90 170, 170 150 S 300 130, 360 150"/>
            <path d="M-20 250 C 60 232, 120 268, 200 248 S 330 232, 420 250"/>
            <path d="M-60 330 C 20 315, 80 345, 150 330"/>
        </g>
        <path class="arv-chao" d="M60 410 H340"/>
        <g class="arv-copa">
            <path class="arv-broto" d="M200 410 V378 M200 392 c-14 0-22-8-24-20 14 0 22 8 24 20z M200 384 c1-14 9-22 22-24-1 14-9 22-22 24z"/>
            <path class="arv-tronco" d="M200 410 C198 340 204 270 200 150"/>
            ${GALHOS.map(([x1, y1, x2, y2]) => `<path class="arv-galho" d="M${x1} ${y1} Q${(x1 + x2) / 2} ${y2 + 12} ${x2} ${y2}"/>`).join('')}
            ${COPA.map(([x, y], i) => `<g transform="rotate(${(i * 47) % 180 - 90} ${x} ${y})"><ellipse class="arv-folha" cx="${x}" cy="${y}" rx="12" ry="7" style="--a:-${(i * 0.37) % 2}s"/></g>`).join('')}
            ${COPA.filter((_, i) => i % 3 === 1).map(([x, y], i) => `<circle class="arv-fruto" cx="${x + 4}" cy="${y + 10}" r="6" style="--a:-${(i * 0.5) % 2}s"/>`).join('')}
        </g>
        <g class="arv-particulas">${particulas(id)}</g>`;
    return svg;
}

/** Desenha a árvore para um ponto do ano (0–1). */
function desenharArvore(svg, p) {
    const lim = (v) => Math.min(1, Math.max(0, v));
    const tronco = svg.querySelector('.arv-tronco');
    const crescer = lim((p - 0.02) / 0.22); // o tronco cresce de janeiro até março
    const L = tronco.getTotalLength();
    tronco.style.strokeDasharray = L;
    tronco.style.strokeDashoffset = L * (1 - crescer);
    tronco.style.strokeWidth = 4 + crescer * 8;
    svg.querySelector('.arv-broto').style.opacity = lim(1 - (p - 0.03) / 0.04);
    svg.querySelectorAll('.arv-galho').forEach((g, i) => {
        const l = g.getTotalLength();
        const v = lim((p - GALHOS[i][4]) / 0.05);
        g.style.strokeDasharray = l;
        g.style.strokeDashoffset = l * (1 - v);
    });
    // folhas: nascem até junho, no inverno ficam geladas, na colheita vão caindo
    const folhas = svg.querySelectorAll('.arv-folha');
    folhas.forEach((f, i) => {
        const nasce = 0.09 + (i / folhas.length) * 0.3;
        const cai = 0.86 + ((i * 7) % folhas.length) / folhas.length * 0.13;
        let v = lim((p - nasce) / 0.05);
        if (p > cai) v = lim(1 - (p - cai) / 0.03);
        f.style.opacity = v;
        f.style.scale = 0.4 + v * 0.6;
    });
    svg.querySelectorAll('.arv-fruto').forEach((f, i, todos) => {
        const v = lim((p - (0.66 + (i / todos.length) * 0.18)) / 0.05);
        f.style.opacity = v;
        f.style.scale = v;
    });
}

export function initTemporada() {
    const { t, data, emBreve } = temporadaDe(hojeSP());
    if (!t) return;
    const pr = progresso(t, data);
    if (emBreve) { pr.ano = 0; pr.temporada = 0; }
    const diasPara = emBreve ? Math.ceil(emBreve / DIA) : 0;
    const raiz = document.documentElement;
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // O site inteiro veste as cores da temporada vigente (ou da pedida em ?temporada).
    // T1 e o "em breve" usam a base violeta.
    if (t.site && !emBreve) {
        for (const [nome, cor] of Object.entries(t.site)) raiz.style.setProperty(`--${nome}`, cor);
    }
    // guarda para a volta à página inicial, que não tem abertura para esconder a troca (ver index.html)
    if (!new URLSearchParams(location.search).has('temporada')) {
        try { sessionStorage.setItem('mag-cores', JSON.stringify(emBreve ? null : t.site)); } catch { /* sem armazenamento */ }
    }
    const vars = `--t-l1:${t.cores.l1};--t-l2:${t.cores.l2};--t-l3:${t.cores.l3};--t-destaque:${t.cores.destaque};--t-folha:${t.cores.folha}`;

    const aba = document.createElement('button');
    aba.className = 'temporada-aba';
    aba.type = 'button';
    aba.setAttribute('aria-controls', 'temporada');
    aba.setAttribute('aria-expanded', 'false');
    aba.setAttribute('style', vars);
    aba.setAttribute('aria-label', `Tempo de ${t.verbo}: ${t.t} ${pr.anoNum}`);
    const roda = emBreve ? `EM BREVE ✦ TEMPO DE ${t.verbo.toUpperCase()} ✦ ${pr.anoNum} ✦\u00a0` : `TEMPO DE ${t.verbo.toUpperCase()} ✦ ${t.t} ✦ ${pr.anoNum} ✦\u00a0`;
    aba.innerHTML = `<span class="ta-roda"><svg class="ta-anel" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="taCirculo" d="M60 60 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0"/></defs><text><textPath href="#taCirculo" textLength="288" lengthAdjust="spacing">${roda}</textPath></text></svg></span><span class="ta-icone">${ICONE[t.id]}</span>`;

    const tela = document.createElement('div');
    tela.className = 'temporada';
    tela.id = 'temporada';
    tela.hidden = true;
    tela.dataset.estacao = t.id;
    tela.setAttribute('role', 'dialog');
    tela.setAttribute('aria-modal', 'true');
    tela.setAttribute('aria-labelledby', 'tpTitulo');
    tela.setAttribute('style', vars);
    const marcos = TEMPORADAS.map((s, i) => `<span class="tp-seg${s === t ? ' atual' : ''}${pr.segmentos[i] < 0.12 ? ' curto' : ''}" style="flex:${pr.segmentos[i]}"><b>${s.t}</b> <em>${s.estacao}</em></span>`).join('');
    tela.innerHTML = `
        <div class="tp-luzes" aria-hidden="true"><span class="tp-luz a"></span><span class="tp-luz b"></span><span class="tp-luz c"></span></div>
        <div class="tp-wrap">
            <div class="tp-texto">
                <div class="tp-rot tp-anima"><b>${emBreve ? 'Em breve' : pr.anoNum}</b><i></i>${emBreve ? `Temporada 1 de ${pr.anoNum} · começa em 1º de janeiro` : `Temporada ${t.t.slice(1)} · ${t.periodo}`}</div>
                <h2 class="tp-titulo tp-anima" id="tpTitulo">Tempo de <span>${t.verbo}</span></h2>
                <p class="tp-lead tp-anima">${t.texto}</p>
                <dl class="tp-itens tp-anima">${t.itens.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
                <blockquote class="tp-vers tp-anima">${t.versiculo[0]}<cite>${t.versiculo[1]}</cite></blockquote>
                <div class="tp-prog tp-anima">
                    <div class="tp-prog-topo"><span>Estação: ${t.estacao}</span><span>${emBreve ? (diasPara === 1 ? 'Começa amanhã' : `Começa em ${diasPara} dias`) : `${Math.round(pr.temporada * 100)}% da temporada · ${pr.faltam === 1 ? 'falta 1 dia' : `faltam ${pr.faltam} dias`}`}</span></div>
                    <div class="tp-barra"><span class="tp-fill" style="width:${(pr.ano * 100).toFixed(1)}%"></span><span class="tp-hoje" style="left:${(pr.ano * 100).toFixed(1)}%"></span></div>
                    <div class="tp-segs">${marcos}</div>
                </div>
            </div>
            <div class="tp-arvore"></div>
        </div>
        <button class="tp-fechar" type="button" aria-label="Fechar temporada">✕</button>`;
    const arvore = svgArvore(t.id);
    tela.querySelector('.tp-arvore').append(arvore);
    const ondas = document.createElement('div');
    ondas.className = 'tp-ondas';
    ondas.setAttribute('aria-hidden', 'true');
    ondas.setAttribute('style', vars);
    ondas.innerHTML = '<span></span><span></span>';
    document.body.append(ondas, tela, aba);
    desenharArvore(arvore, pr.ano);

    let aberta = false;
    let animando = false; // trava cliques enquanto a tela abre ou fecha
    const estado = { p: 0 };
    const abrir = () => {
        if (aberta || animando) return;
        aberta = true;
        tela.hidden = false;
        aba.setAttribute('aria-expanded', 'true');
        aba.classList.add('aberta');
        raiz.classList.add('temporada-aberta');
        if (reduzir) { desenharArvore(arvore, pr.ano); return; }
        const r = aba.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const origem = `${cx}px ${cy}px`;
        // raio exato até o canto mais longe: assim o círculo cresce visível o tempo todo
        const raio = `${Math.ceil(Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy))) + 2}px`;
        gsap.killTweensOf([tela, estado, '.tp-anima']);
        animando = true;
        // preenchimento em ondas: uma onda na cor de destaque, outra na cor da luz e, por cima, a tela
        const [o1, o2] = ondas.children;
        gsap.killTweensOf([o1, o2]);
        gsap.set(ondas, { display: 'block' });
        gsap.fromTo(o1, { clipPath: `circle(0px at ${origem})`, opacity: 1 }, { clipPath: `circle(${raio} at ${origem})`, duration: 0.85, ease: 'power1.inOut' });
        gsap.fromTo(o2, { clipPath: `circle(0px at ${origem})`, opacity: 1 }, { clipPath: `circle(${raio} at ${origem})`, duration: 0.9, delay: 0.15, ease: 'power1.inOut' });
        gsap.fromTo(tela, { clipPath: `circle(0px at ${origem})` }, { clipPath: `circle(${raio} at ${origem})`, duration: 0.95, delay: 0.3, ease: 'power1.inOut', onComplete: () => { animando = false; gsap.set(ondas, { display: 'none' }); if (aberta) raiz.classList.add('temporada-cobriu'); } });
        gsap.fromTo('.tp-luz', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: (i) => [0.75, 0.55, 0.3][i], duration: 1, delay: 0.6, ease: 'power2.out' });
        gsap.fromTo('.tp-anima', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.06, delay: 0.75, ease: 'power3.out' });
        gsap.fromTo('.tp-fill', { scaleX: 0 }, { scaleX: 1, duration: 0.9, delay: 0.9, ease: 'power3.out' });
        // a árvore cresce de janeiro até hoje
        estado.p = 0;
        gsap.to(estado, { p: pr.ano, duration: 1.8, delay: 0.7, ease: 'power2.out', onUpdate: () => desenharArvore(arvore, estado.p) });
    };
    const fechar = () => {
        if (!aberta || animando) return;
        aberta = false;
        aba.setAttribute('aria-expanded', 'false');
        aba.classList.remove('aberta');
        raiz.classList.remove('temporada-cobriu');
        const fim = () => { tela.hidden = true; raiz.classList.remove('temporada-aberta'); };
        if (reduzir) return fim();
        const r = aba.getBoundingClientRect();
        // para tudo o que ainda estiver crescendo antes de fechar
        gsap.killTweensOf([tela, estado, '.tp-anima', '.tp-luz', '.tp-fill', ...ondas.children]);
        gsap.set(ondas, { display: 'none' });
        animando = true;
        gsap.to(tela, { clipPath: `circle(0px at ${r.left + r.width / 2}px ${r.top + r.height / 2}px)`, duration: 0.35, ease: 'power2.in', onComplete: () => { animando = false; fim(); } });
    };

    aba.addEventListener('click', () => (aberta ? fechar() : abrir()));
    // o anel gira sempre; no hover acelera aos poucos, sem dar tranco
    // o giro é uma animação CSS; aqui só mudamos a velocidade dela (playbackRate não volta o anel pro início)
    const giro = reduzir ? null : aba.querySelector('.ta-roda').getAnimations()[0];
    const vel = { v: 1 };
    const acelera = (v) => giro && gsap.to(vel, { v, duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: () => { giro.playbackRate = vel.v; } });
    if (fino) {
        aba.addEventListener('pointerenter', () => { acelera(2.6); abrir(); });
        aba.addEventListener('pointerleave', () => acelera(1));
    }
    tela.querySelector('.tp-fechar').addEventListener('click', fechar);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });
}
