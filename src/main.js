/**
 * MAG Zona Sul • Marcando a Geração
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import '@fontsource-variable/unbounded';
import '@fontsource-variable/dm-sans';
import '@fontsource/dm-mono/latin-500.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/silkscreen/latin-400.css';
import '@fontsource/caveat/latin-700.css';
import './styles/main.css';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ============================================
// Encontro semanal: sábado às 15h30 (horário de Brasília, UTC-3)
// ============================================
const ENCONTRO = { diaSemana: 6, hora: 15, minuto: 30, duracaoMin: 150 };
const FUSO_SP_MIN = -3 * 60;

/** Próximo encontro (ou o que está acontecendo agora) como Date em UTC. */
function proximoEncontro(agora = new Date()) {
    // "agora" no relógio de São Paulo, representado em UTC
    const sp = new Date(agora.getTime() + FUSO_SP_MIN * 60000);
    const alvo = new Date(Date.UTC(sp.getUTCFullYear(), sp.getUTCMonth(), sp.getUTCDate(), ENCONTRO.hora, ENCONTRO.minuto));
    const dias = (ENCONTRO.diaSemana - sp.getUTCDay() + 7) % 7;
    alvo.setUTCDate(alvo.getUTCDate() + dias);
    const fim = alvo.getTime() + ENCONTRO.duracaoMin * 60000;
    if (fim <= sp.getTime()) alvo.setUTCDate(alvo.getUTCDate() + 7);
    // volta para UTC real
    return { inicio: new Date(alvo.getTime() - FUSO_SP_MIN * 60000), sp: alvo };
}

function initContagem() {
    const box = document.getElementById('contagem');
    const rotulo = document.getElementById('proximoData');
    if (!box || !rotulo) return;
    const original = box.innerHTML;
    const campo = (c) => box.querySelector(`[data-c="${c}"]`);
    const dois = (n) => String(n).padStart(2, '0');

    const atualizar = () => {
        const agora = new Date();
        const { inicio, sp } = proximoEncontro(agora);
        rotulo.textContent = `Sábado ${dois(sp.getUTCDate())}/${dois(sp.getUTCMonth() + 1)}`;
        const resta = Math.max(0, inicio.getTime() - agora.getTime());
        if (resta === 0) {
            box.innerHTML = '<div class="hora" style="flex:1"><small class="l">AGORA</small><strong>ACONTECENDO!</strong></div>';
            return;
        }
        if (!campo('d')) box.innerHTML = original;
        const min = Math.floor(resta / 60000);
        campo('d').textContent = dois(Math.floor(min / 1440));
        campo('h').textContent = dois(Math.floor((min % 1440) / 60));
        campo('m').textContent = dois(min % 60);
    };
    atualizar();
    setInterval(atualizar, 30000);
}

// ============================================
// Animações (referências: Dunamis, Elevation Rhythm, Lagoinha, Bethel)
// Tudo desliga com "reduzir movimento".
// ============================================
const ehPonteiroFino = window.matchMedia('(pointer: fine)').matches;

/** Títulos sobem linha a linha por trás de uma máscara. */
function initTitulos() {
    gsap.utils.toArray('.dividir').forEach((el) => {
        const intro = el.hasAttribute('data-intro');
        SplitText.create(el, {
            type: 'lines',
            mask: 'lines',
            linesClass: 'linha-txt',
            autoSplit: true,
            onSplit: (self) => gsap.from(self.lines, {
                yPercent: 110,
                duration: intro ? 1 : 0.9,
                stagger: 0.1,
                ease: 'expo.out',
                delay: intro ? 0.1 : 0,
                scrollTrigger: intro ? undefined : { trigger: el, start: 'top 85%', once: true },
            }),
        });
    });
}

function initEntrada() {
    gsap.from('.entra', { y: 30, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', delay: 0.35 });
}

function initReveal() {
    ScrollTrigger.batch('.rev', {
        start: 'top 88%',
        once: true,
        onEnter: (els) => gsap.from(els, { y: 36, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out' }),
    });
}

/** Faixas correndo: aceleram com a rolagem e invertem o sentido ao subir. */
function initFaixas() {
    const trilhos = [...document.querySelectorAll('.faixa-trilho, .gigante-trilho')];
    if (!trilhos.length) return;
    document.documentElement.classList.add('js-faixa');
    let sentido = 1;
    const tweens = trilhos.map((t, i) => {
        const tw = gsap.to(t, { xPercent: -50, duration: t.classList.contains('gigante-trilho') ? 40 : 50, ease: 'none', repeat: -1 });
        tw.totalTime(tw.duration() * 100 + i * 7); // margem para poder voltar
        return tw;
    });
    ScrollTrigger.create({
        onUpdate: (self) => {
            sentido = self.direction;
            const extra = Math.min(Math.abs(self.getVelocity()) / 250, 6);
            tweens.forEach((tw) => {
                tw.timeScale(sentido * (1 + extra));
                gsap.to(tw, { timeScale: sentido, duration: 0.8, ease: 'power2.out', overwrite: true });
            });
        },
    });
}

/** Luzes: seguem o mouse no topo e andam em paralaxe com a rolagem. */
function initLuzes() {
    gsap.utils.toArray('.com-luz').forEach((secao) => {
        secao.querySelectorAll('.luz').forEach((luz, i) => {
            gsap.fromTo(luz, { '--sy': `${-60 - i * 30}px` }, {
                '--sy': `${60 + i * 30}px`,
                ease: 'none',
                scrollTrigger: { trigger: secao, start: 'top bottom', end: 'bottom top', scrub: true },
            });
        });
    });
    if (!ehPonteiroFino) return;
    const hero = document.querySelector('.hero');
    if (!hero) return;
    const luzes = [...hero.querySelectorAll('.luz')].map((luz, i) => ({
        f: [60, -45, 35][i] || 30,
        x: gsap.quickTo(luz, '--px', { duration: 1.4, ease: 'power3.out', unit: 'px' }),
        y: gsap.quickTo(luz, '--py', { duration: 1.4, ease: 'power3.out', unit: 'px' }),
    }));
    hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        luzes.forEach((l) => { l.x(nx * l.f * 2); l.y(ny * l.f * 2); });
    });
}

/** Versículo acende palavra por palavra conforme rola. */
function initVersiculo() {
    const p = document.querySelector('.palavras');
    if (!p) return;
    const split = SplitText.create(p, { type: 'words', wordsClass: 'w' });
    gsap.fromTo(split.words, { opacity: 0.15 }, {
        opacity: 1,
        stagger: 0.1,
        ease: 'none',
        scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: true },
    });
}

/** Arte do acamp abre como uma janela (clip) e a imagem desacelera. */
function initAcamp() {
    const fig = document.querySelector('.acamp-arte');
    if (!fig) return;
    const img = fig.querySelector('img');
    const tl = gsap.timeline({ scrollTrigger: { trigger: fig, start: 'top 90%', end: 'center 55%', scrub: true } });
    tl.fromTo(fig, { clipPath: 'inset(16% 14% 16% 14% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', ease: 'none' }, 0)
      .fromTo(img, { scale: 1.25 }, { scale: 1, ease: 'none' }, 0);
}

/** Botões magnéticos (só com mouse). */
function initIma() {
    if (!ehPonteiroFino) return;
    document.querySelectorAll('.ima').forEach((el) => {
        const x = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
        const y = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });
        el.addEventListener('pointermove', (e) => {
            const r = el.getBoundingClientRect();
            x((e.clientX - r.left - r.width / 2) * 0.25);
            y((e.clientY - r.top - r.height / 2) * 0.35);
        });
        el.addEventListener('pointerleave', () => {
            gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)', overwrite: true });
        });
    });
}

function initAnimacoes() {
    if (reduzirMovimento) return;
    document.fonts.ready.then(() => {
        initTitulos();
        initEntrada();
        initReveal();
        initFaixas();
        initLuzes();
        initVersiculo();
        initAcamp();
        initIma();
        ScrollTrigger.refresh();
    });
}

// ============================================
// Partículas leves no hero
// ============================================
function initParticulas() {
    const canvas = document.getElementById('particleCanvas');
    if (!canvas || reduzirMovimento) return;
    const ctx = canvas.getContext('2d');
    const cores = ['rgba(255,255,255,', 'rgba(201,184,255,']; // estrelas: branco e lilás
    let pontos = [];
    let w = 0;
    let h = 0;
    let rodando = true;

    const redimensionar = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = canvas.offsetWidth;
        h = canvas.offsetHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const qtd = Math.min(60, Math.floor((w * h) / 22000));
        pontos = Array.from({ length: qtd }, () => ({
            x: Math.random() * w,
            y: Math.random() * h,
            r: Math.random() * 2 + 0.6,
            vx: (Math.random() - 0.5) * 0.25,
            vy: -Math.random() * 0.35 - 0.05,
            a: Math.random() * 0.5 + 0.2,
            c: cores[Math.random() < 0.7 ? 0 : 1],
        }));
    };

    const desenhar = () => {
        if (!rodando) return;
        ctx.clearRect(0, 0, w, h);
        for (const p of pontos) {
            p.x += p.vx;
            p.y += p.vy;
            if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
            if (p.x < -5) p.x = w + 5;
            if (p.x > w + 5) p.x = -5;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = p.c + p.a + ')';
            ctx.fill();
        }
        requestAnimationFrame(desenhar);
    };

    // pausa quando o hero sai da tela
    new IntersectionObserver(([e]) => {
        const estava = rodando;
        rodando = e.isIntersecting;
        if (rodando && !estava) requestAnimationFrame(desenhar);
    }).observe(canvas);

    window.addEventListener('resize', redimensionar);
    redimensionar();
    requestAnimationFrame(desenhar);
}

// ============================================
// Topo: barra flutuante, "Zona Sul" vivo e indicador do menu
// ============================================

/**
 * "zona sul" fica no lugar de sempre do logo, em branco, e troca de fonte com uma mexidinha.
 * Cada temporada pode trocar a lista de fontes (ZS_FONTES) ou pôr um GIF em data-zs-gif no <header>.
 */
const ZS_FONTES = [
    { family: '"DM Sans Variable", "DM Sans", sans-serif', weight: 700, style: 'normal' },
    { family: '"Instrument Serif", serif', weight: 400, style: 'italic' },
    { family: '"Unbounded Variable", "Unbounded", sans-serif', weight: 800, style: 'normal' },
    { family: '"Caveat", cursive', weight: 700, style: 'normal' },
    { family: '"DM Mono", monospace', weight: 500, style: 'normal' },
    { family: '"Silkscreen", monospace', weight: 400, style: 'normal' },
];

function initZonaSul() {
    const zs = document.querySelector('.topo .zs');
    if (!zs) return;
    const gif = document.getElementById('topo')?.dataset.zsGif;
    if (gif) {
        const img = new Image();
        img.src = gif;
        img.alt = '';
        zs.appendChild(img);
        zs.classList.add('tem-gif');
        return;
    }
    const txt = zs.querySelector('.zs-txt');
    const aplicar = (f) => {
        txt.style.fontFamily = f.family;
        txt.style.fontWeight = f.weight;
        txt.style.fontStyle = f.style;
        // ajusta o tamanho para caber na mesma largura e altura do "zona sul" original
        txt.style.fontSize = '100px';
        const w = txt.offsetWidth;
        const h = txt.offsetHeight;
        const tam = Math.min((100 * zs.clientWidth) / w, (100 * zs.clientHeight * 1.5) / h);
        txt.style.fontSize = `${tam.toFixed(2)}px`;
    };
    const carregar = ZS_FONTES.map((f) => document.fonts.load(`${f.style} ${f.weight} 20px ${f.family}`).catch(() => {}));
    Promise.all(carregar).then(() => {
        aplicar(ZS_FONTES[0]);
        if (reduzirMovimento) return;
        let i = 0;
        const trocar = () => {
            i = (i + 1) % ZS_FONTES.length;
            gsap.timeline()
                .to(txt, { scaleY: 0.1, scaleX: 1.15, duration: 0.12, ease: 'power2.in' })
                .add(() => aplicar(ZS_FONTES[i]))
                .to(txt, { scaleY: 1, scaleX: 1, duration: 0.7, ease: 'elastic.out(1.1, 0.35)' })
                .fromTo(txt, { rotation: gsap.utils.random(-7, 7) }, { rotation: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' }, '<');
        };
        gsap.delayedCall(2, function loop() { trocar(); gsap.delayedCall(2.2, loop); });
        window.addEventListener('resize', () => aplicar(ZS_FONTES[i]));
    });
}

function initTopo() {
    const topo = document.getElementById('topo');
    if (!topo) return;
    const nav = document.getElementById('nav');
    // No topo da página a barra fica no lugar dela e rola junto com a página.
    // Depois, ela só aparece quando a pessoa rola pra cima, e some de novo ao descer.
    // Ao voltar até o começo, ela encaixa de volta na posição inicial.
    let ultimo = window.scrollY;
    const limite = () => topo.offsetHeight + 40;
    window.addEventListener('scroll', () => {
        const y = Math.max(0, window.scrollY);
        const menuAberto = nav && nav.classList.contains('aberto');
        const subindo = y < ultimo;
        if (menuAberto) { ultimo = y; return; }
        if (!topo.classList.contains('fixo')) {
            if (y > limite() && subindo) {
                topo.classList.add('fixo');
                topo.getBoundingClientRect(); // garante a transição de entrada
                topo.classList.add('visivel');
            }
        } else if (y <= 2) {
            topo.classList.remove('fixo', 'visivel'); // encaixa no lugar
        } else if (subindo && ultimo - y > 2) {
            topo.classList.add('visivel');
        } else if (!subindo && y - ultimo > 2) {
            topo.classList.remove('visivel');
            if (y <= limite()) topo.classList.remove('fixo');
        }
        topo.classList.toggle('rolado', y > 40);
        ultimo = y;
    }, { passive: true });

    if (!reduzirMovimento) {
        gsap.timeline({ delay: 0.1 })
            .from('.topo .wrap', { yPercent: -160, opacity: 0, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity' })
            .from('.logo', { opacity: 0, scale: 0.6, rotate: -8, duration: 0.6, ease: 'back.out(2)' }, '-=0.6')
            .from('.nav .link', { opacity: 0, y: -12, duration: 0.5, stagger: 0.06, ease: 'power3.out' }, '-=0.45')
            .from('.topo-acoes > *', { opacity: 0, scale: 0.8, duration: 0.5, ease: 'back.out(2)' }, '-=0.4');
    }

    // indicador que desliza atrás do link (desktop)
    const ind = nav?.querySelector('.nav-ind');
    if (!ind || !window.matchMedia('(min-width: 861px)').matches) return;
    const mover = (link) => {
        if (!link) return gsap.to(ind, { opacity: 0, duration: 0.25 });
        gsap.to(ind, { x: link.offsetLeft, width: link.offsetWidth, opacity: 1, duration: reduzirMovimento ? 0 : 0.45, ease: 'expo.out' });
    };
    nav.querySelectorAll('.link').forEach((l) => l.addEventListener('pointerenter', () => mover(l)));
    nav.addEventListener('pointerleave', () => mover(nav.querySelector('.link.ativo')));
    new MutationObserver(() => {
        if (!nav.matches(':hover')) mover(nav.querySelector('.link.ativo'));
    }).observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
}

// ============================================
// Menu
// ============================================
function initMenu() {
    const nav = document.getElementById('nav');
    const botao = document.getElementById('menuToggle');
    if (!nav || !botao) return;
    const definir = (aberto) => {
        nav.classList.toggle('aberto', aberto);
        botao.setAttribute('aria-expanded', String(aberto));
        botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
        document.body.classList.toggle('travado', aberto);
        if (aberto && !reduzirMovimento) gsap.from('.nav .link', { y: 40, opacity: 0, duration: 0.6, stagger: 0.06, ease: 'expo.out', clearProps: 'all' });
    };
    botao.addEventListener('click', () => definir(!nav.classList.contains('aberto')));
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => definir(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') definir(false); });
}

function initNavAtiva() {
    const links = [...document.querySelectorAll('.nav .link')];
    const secoes = links.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);
    const obs = new IntersectionObserver((entradas) => {
        entradas.forEach((e) => {
            if (!e.isIntersecting) return;
            links.forEach((l) => l.classList.toggle('ativo', l.getAttribute('href') === '#' + e.target.id));
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secoes.forEach((s) => obs.observe(s));
}

// ============================================
// Easter egg: Konami Code
// ============================================
function initEaster() {
    const modal = document.getElementById('easter');
    const fechar = document.getElementById('easterFechar');
    if (!modal || !fechar) return;
    const codigo = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let i = 0;
    const abrir = () => {
        modal.hidden = false;
        fechar.focus();
        if (!reduzirMovimento) gsap.from('.easter-box', { scale: 0.8, opacity: 0, duration: 0.4, ease: 'back.out(2)' });
    };
    const sair = () => { modal.hidden = true; };
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modal.hidden) return sair();
        i = e.key.toLowerCase() === codigo[i].toLowerCase() ? i + 1 : (e.key === codigo[0] ? 1 : 0);
        if (i === codigo.length) { i = 0; abrir(); }
    });
    fechar.addEventListener('click', sair);
    modal.addEventListener('click', (e) => { if (e.target === modal) sair(); });
}

document.addEventListener('DOMContentLoaded', () => {
    const ano = document.getElementById('ano');
    if (ano) ano.textContent = String(new Date().getFullYear());
    initZonaSul();
    initTopo();
    initAnimacoes();
    initParticulas();
    initMenu();
    initNavAtiva();
    initContagem();
    initEaster();
});
