/**
 * MAG Zona Sul • Marcando a Geração
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import '@fontsource-variable/unbounded';
import '@fontsource-variable/anybody/standard.css';
import '@fontsource-variable/dm-sans';
import '@fontsource/dm-mono/latin-500.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/silkscreen/latin-400.css';
import '@fontsource/caveat/latin-700.css';
import './styles/main.css';
import './styles/galeria.css';
import './styles/natal.css';
import { buscarAlbuns, contarFotos, dataPorExtenso, el, fitaDeFotos } from './galeria/comum.js';
import { initTemporada } from './temporada.js';
import { fecharJanela } from './janela.js';
import { proximoEncontro, RETORNO } from './encontro.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initContagem() {
    const box = document.getElementById('contagem');
    const rotulo = document.getElementById('proximoData');
    if (!box || !rotulo) return;
    if (!RETORNO) { // sem data de volta: o card chama para o 365 Dias com Jesus
        if (Date.now() >= Date.parse('2027-01-01T00:00:00-03:00')) document.getElementById('feriasInicio').textContent = 'Já começou, vem ler com a gente.';
        return;
    }
    const retorno = new Date(`${RETORNO}T00:00:00-03:00`);
    box.closest('.hero-card').classList.remove('ferias');
    document.getElementById('feriasDia')?.remove();
    document.getElementById('feriasVolta')?.remove();
    box.hidden = false;
    document.getElementById('proximoRot').textContent = 'Próximo MAG';
    document.getElementById('proximoTxt').textContent = 'CG Zona Sul • Rua Moreira e Costa, Ipiranga';
    const btn = document.getElementById('proximoBtn');
    btn.textContent = 'Como chegar';
    btn.target = '_blank';
    btn.rel = 'noopener noreferrer';
    btn.href = 'https://www.google.com/maps/search/?api=1&query=Comunidade%20da%20Gra%C3%A7a%20Zona%20Sul%2C%20Rua%20Moreira%20e%20Costa%2C%20Ipiranga%2C%20S%C3%A3o%20Paulo';
    const original = box.innerHTML;
    const campo = (c) => box.querySelector(`[data-c="${c}"]`);
    const dois = (n) => String(n).padStart(2, '0');

    const atualizar = () => {
        const agora = new Date();
        const { inicio, sp } = proximoEncontro(agora < retorno ? retorno : agora);
        rotulo.textContent = `Sábado ${dois(sp.getUTCDate())}/${dois(sp.getUTCMonth() + 1)} • 18h`;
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
    gsap.utils.toArray('.dividir:not([data-intro])').forEach((el) => {
        const intro = false;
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

/** Entrada do site: as luzes acendem, o título sobe, o resto chega e o topo aparece por último. */
function initEntrada() {
    const raiz = document.documentElement;
    const modo = raiz.dataset.abertura; // completa, curta ou nenhuma (decidido no <head> do index.html)
    if (modo === 'nenhuma') { document.getElementById('abertura')?.remove(); return; }
    const curta = modo === 'curta';
    const titulo = document.querySelector('.hero .titulo');
    const linhas = titulo ? SplitText.create(titulo, { type: 'lines', mask: 'lines', linesClass: 'linha-txt' }).lines : [];
    const cortina = document.getElementById('abertura');
    const comAbertura = cortina && !location.hash; // não roda ao abrir direto numa seção
    gsap.set(linhas, { yPercent: 110 });
    gsap.set('.entra', { opacity: 0, y: 24 });
    gsap.set(['.topo .wrap', '.faixa'], { opacity: 0 });
    gsap.set('.mag-fundo', { opacity: 0, yPercent: 10 });
    gsap.set('.topo .wrap', { y: comAbertura ? 0 : -16 });
    if (!comAbertura) cortina?.remove();
    else cortina.style.display = 'grid';
    raiz.classList.remove('intro');

    const site = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
        .from('.hero .luz', { opacity: 0, '--s': 0.6, duration: 2.2, stagger: 0.15, ease: 'power2.out' }, 0)
        .to(linhas, { yPercent: 0, duration: 1.3, stagger: 0.14, ease: 'expo.out' }, 0.25)
        .to('.entra', { opacity: 1, y: 0, duration: 1.1, stagger: 0.12 }, 0.7)
        .to('.mag-fundo', { opacity: 1, yPercent: 0, duration: 2.4, ease: 'expo.out' }, 0.5)
        .to('.faixa', { opacity: 1, duration: 1 }, 1.2)
        // Natal: as luzinhas descem da barra e acendem uma a uma
        .from('.natal-luzes', { opacity: 0, y: -40, duration: 1.2 }, 1.2)
        .from('.natal-luzes i', { opacity: 0.15, duration: 0.3, stagger: 0.05 }, 1.7)
        .timeScale(curta ? 1.7 : 1.25);

    if (!comAbertura) {
        site.to('.topo .wrap', { opacity: 1, y: 0, duration: 1.1, ease: 'power2.out', clearProps: 'transform,opacity' }, 1.05)
            .from('.nav .link', { opacity: 0, y: -6, duration: 0.8, stagger: 0.06 }, 1.2)
            .play();
        return;
    }

    // Abertura: logo no meio com a luz da temporada, "zona sul" trocando de fonte, logo voa pro topo.
    // A curta pula a troca de fontes.
    const logo = cortina.querySelector('.logo');
    const zs = cortina.querySelector('.zs');
    const luz = cortina.querySelector('.abertura-luz');
    const voo = curta ? 0.65 : 0.85;
    const alvo = document.querySelector('.topo .logo');
    ajustarZS(zs, ZS_FONTES[0]);
    gsap.set(alvo, { opacity: 0 });
    const tl = gsap.timeline();
    // 1) o "mag" e a luz aparecem no meio
    tl.from(logo, { opacity: 0, scale: 0.94, y: 12, filter: 'blur(8px)', duration: curta ? 0.35 : 0.7, ease: 'power3.out', transformOrigin: '50% 50%', clearProps: 'filter' });
    tl.fromTo(luz, { opacity: 0, yPercent: 40 }, { opacity: 1, yPercent: 0, duration: curta ? 0.4 : 1, ease: 'power2.out' }, 0);
    if (!curta) {
        // espera as fontes do "zona sul" (carregam enquanto o logo aparece); se demorarem, segue sem a troca
        tl.add(() => {
            tl.pause();
            Promise.race([carregarFontesZS().then(() => true), new Promise((r) => setTimeout(r, 900))])
                .then((ok) => (ok ? tl.resume() : tl.play('voo')));
        }, 0.75);
        // 2) o "zona sul" passa pelas fontes e volta pra original
        [...ZS_FONTES.slice(1), ZS_FONTES[0]].forEach((f, k) => {
            tl.to(zs, { scaleY: 0.15, duration: 0.06, ease: 'power2.in' }, 0.8 + k * 0.18)
                .add(() => ajustarZS(zs, f))
                .to(zs, { scaleY: 1, duration: 0.11, ease: 'back.out(3)' });
        });
    }
    // 3) segura o logo completo e voa pro topo
    tl.addLabel('voo', curta ? '+=0.05' : '+=0.3');
    tl.add(() => {
        // FLIP: do meio da tela até o lugar do logo no topo
        const de = logo.getBoundingClientRect();
        const para = alvo.getBoundingClientRect();
        gsap.set(logo, { transformOrigin: '0 0' });
        gsap.to(logo, {
            x: `+=${para.left - de.left}`,
            y: `+=${para.top - de.top}`,
            scale: para.height / de.height,
            duration: voo,
            ease: 'expo.inOut',
        });
        gsap.to(cortina, { backgroundColor: 'rgba(9, 9, 11, 0)', duration: voo, ease: 'power2.inOut' });
        gsap.to(luz, { opacity: 0, yPercent: 30, duration: voo, ease: 'power2.inOut', overwrite: true });
        site.play(0);
        gsap.to('.topo .wrap', { opacity: 1, duration: 0.5, delay: voo * 0.68, ease: 'power2.out', clearProps: 'transform,opacity' });
        gsap.delayedCall(voo + 0.02, () => { gsap.set(alvo, { opacity: 1 }); cortina.remove(); });
    }, 'voo');
}

function initReveal() {
    // os itens já começam escondidos (CSS .js-rev .rev), assim não aparecem antes da animação
    gsap.set('.rev', { y: 36, opacity: 0 });
    ScrollTrigger.batch('.rev', {
        start: 'top 88%',
        once: true,
        onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }),
    });
}

/** Faixas correndo: aceleram com a rolagem e invertem o sentido ao subir. */
function initFaixas() {
    const trilhos = [...document.querySelectorAll('.faixa-trilho, .gigante-trilho')];
    if (!trilhos.length) return;
    // cada metade do trilho precisa ser mais larga que a tela, senão sobra um vão no fim do texto
    trilhos.forEach((t) => {
        const original = [...t.children];
        while (t.scrollWidth < window.innerWidth * 2 + 400 && t.children.length < 40) {
            original.forEach((c) => t.append(c.cloneNode(true)));
        }
    });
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
    // MAG gigante do topo: sobe mais devagar que a página ao rolar
    const mag = document.querySelector('.mag-fundo');
    if (mag) gsap.to(mag, { y: 160, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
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
    gsap.fromTo(split.words, { opacity: 0.25 }, {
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
    // entrada única e suave (só transform/opacity, sem clip-path no scroll)
    gsap.set(fig, { opacity: 0, y: 60, scale: 0.92, rotate: -2 });
    gsap.set(img, { scale: 1.18 });
    ScrollTrigger.create({
        trigger: fig,
        start: 'top 85%',
        once: true,
        onEnter: () => {
            gsap.to(fig, { opacity: 1, y: 0, scale: 1, rotate: 0, duration: 1.3, ease: 'expo.out' });
            gsap.to(img, { scale: 1, duration: 1.8, ease: 'expo.out' });
        },
    });
    // passar o mouse no "Reviver" (ou na arte) acende a seção e inclina a arte
    const secao = fig.closest('section');
    const btn = secao.querySelector('.reviver');
    if (ehPonteiroFino && btn) {
        const liga = () => { secao.classList.add('ativo'); gsap.to(fig, { rotate: 2, scale: 1.03, duration: 0.8, ease: 'power3.out', overwrite: 'auto' }); };
        const desliga = () => { secao.classList.remove('ativo'); gsap.to(fig, { rotate: 0, scale: 1, duration: 0.8, ease: 'power3.out', overwrite: 'auto' }); };
        [btn, fig].forEach((el) => { el.addEventListener('pointerenter', liga); el.addEventListener('pointerleave', desliga); });
    }
    // flutua de leve com a rolagem
    gsap.to(fig, { yPercent: -6, ease: 'none', scrollTrigger: { trigger: fig.closest('section'), start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
}

/** Botões magnéticos (só com mouse). */
function initIma() {
    if (!ehPonteiroFino) return;
    document.querySelectorAll('.ima').forEach((el) => {
        // o retorno elástico (overwrite) mata os quickTo, então eles são recriados a cada entrada
        let x, y;
        const cria = () => {
            x = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
            y = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });
        };
        cria();
        el.addEventListener('pointerenter', cria);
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
    document.documentElement.classList.add('js-rev');
    // não espera as fontes do "zona sul": a abertura começa já e carrega elas no meio
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => {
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
// Topo: barra flutuante, "Zona Sul" vivo e indicador do menu
// ============================================

/**
 * "zona sul" fica no lugar de sempre do logo, em branco, e troca de fonte com uma mexidinha.
 * Cada temporada pode trocar a lista de fontes (ZS_FONTES) ou pôr um GIF em data-zs-gif no <header>.
 */
const ZS_FONTES = [
    { orig: true }, // o "zona sul" original do logo (vetor)
    { family: '"DM Sans Variable", "DM Sans", sans-serif', weight: 700, style: 'normal' },
    { family: '"Instrument Serif", serif', weight: 400, style: 'italic' },
    { family: '"Unbounded Variable", "Unbounded", sans-serif', weight: 800, style: 'normal' },
    { family: '"Caveat", cursive', weight: 700, style: 'normal' },
    { family: '"DM Mono", monospace', weight: 500, style: 'normal' },
    { family: '"Silkscreen", monospace', weight: 400, style: 'normal' },
];

/** Aplica uma fonte ao "zona sul" e ajusta o tamanho pra caber no mesmo espaço do original. */
function ajustarZS(zs, f) {
    zs.classList.toggle('orig', !!f.orig);
    if (f.orig) return;
    const txt = zs.querySelector('.zs-txt');
    txt.style.fontFamily = f.family;
    txt.style.fontWeight = f.weight;
    txt.style.fontStyle = f.style;
    txt.style.fontSize = '100px';
    const w = txt.offsetWidth;
    const h = txt.offsetHeight;
    const tam = Math.min((100 * zs.clientWidth) / w, (100 * zs.clientHeight * 1.5) / h);
    txt.style.fontSize = `${tam.toFixed(2)}px`;
}

const carregarFontesZS = () => Promise.all(ZS_FONTES.filter((f) => !f.orig).map((f) => document.fonts.load(`${f.style} ${f.weight} 20px ${f.family}`).catch(() => {})));

function initZonaSul() {
    const abertura = document.documentElement.classList.contains('intro') && !location.hash;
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
    const aplicar = (f) => ajustarZS(zs, f);
    carregarFontesZS().then(() => {
        aplicar(ZS_FONTES[0]);
        if (reduzirMovimento) return;
        let i = 0;
        const trocar = () => {
            i = (i + 1) % ZS_FONTES.length;
            gsap.timeline()
                .to(zs, { scaleY: 0.1, scaleX: 1.15, duration: 0.12, ease: 'power2.in' })
                .add(() => aplicar(ZS_FONTES[i]))
                .to(zs, { scaleY: 1, scaleX: 1, duration: 0.7, ease: 'elastic.out(1.1, 0.35)' })
                .fromTo(zs, { rotation: gsap.utils.random(-7, 7) }, { rotation: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' }, '<');
        };
        gsap.delayedCall(abertura ? 3.5 : 2, function loop() { trocar(); gsap.delayedCall(2.2, loop); });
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
    let subiu = 0;
    const limite = () => topo.offsetHeight + 40;
    // Só troca de fixa para "no lugar dela" com a barra parada: trocar no meio da animação faz ela pular.
    const encaixar = () => {
        if (ultimo <= 2 && topo.classList.contains('visivel') && !topo.getAnimations().length) topo.classList.remove('fixo', 'visivel');
    };
    topo.addEventListener('transitionend', encaixar);
    window.addEventListener('scroll', () => {
        const y = Math.max(0, window.scrollY);
        const menuAberto = nav && nav.classList.contains('aberto');
        const subindo = y < ultimo;
        if (menuAberto) { ultimo = y; return; }
        if (!topo.classList.contains('fixo')) {
            if (subindo) subiu += ultimo - y;
            if (y > limite() && subindo && subiu > 60) {
                // vai direto pra fora da tela, sem animar, e só então desliza pra dentro
                topo.classList.add('fixo', 'sem-animar');
                topo.getBoundingClientRect();
                topo.classList.remove('sem-animar');
                topo.classList.add('visivel');
            }
        } else if (y <= 2) {
            topo.classList.add('visivel'); // termina de entrar e encaixa no lugar
        } else if (subindo) {
            subiu += ultimo - y;
            if (subiu > 60 || y <= limite()) topo.classList.add('visivel'); // só depois de subir um pouco
        } else if (!subindo && y - ultimo > 2) {
            subiu = 0;
            topo.classList.remove('visivel');
        }
        if (!subindo) subiu = 0;
        topo.classList.toggle('rolado', y > 40);
        ultimo = y;
        encaixar();
    }, { passive: true });

    // indicador que desliza atrás do link (desktop)
    const ind = nav?.querySelector('.nav-ind');
    if (!ind || !window.matchMedia('(min-width: 861px)').matches) return;
    const mover = (link) => {
        // overwrite: sem ele, num passar rápido o "mostrar" termina depois do "apagar" e o destaque fica preso
        if (!link) return gsap.to(ind, { opacity: 0, duration: 0.25, overwrite: true });
        gsap.to(ind, { x: link.offsetLeft, width: link.offsetWidth, opacity: 1, duration: reduzirMovimento ? 0 : 0.45, ease: 'expo.out', overwrite: true });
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
        if (aberto) precarregarEstudos();
        if (aberto && !reduzirMovimento) gsap.from('.nav .link', { y: 40, opacity: 0, duration: 0.6, stagger: 0.06, ease: 'expo.out', clearProps: 'all' });
    };
    botao.addEventListener('click', () => definir(!nav.classList.contains('aberto')));
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => definir(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') definir(false); });
}

function initNavAtiva() {
    const links = [...document.querySelectorAll('.nav .link[href^="#"]')];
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
// Estudos: baixa a página antes do clique nos navegadores sem speculation rules (iPhone, Firefox)
// ============================================
let estudosPedido = false;
async function precarregarEstudos() {
    if (estudosPedido || HTMLScriptElement.supports?.('speculationrules')) return;
    estudosPedido = true;
    try {
        const html = await (await fetch('/estudos/')).text();
        const pagina = new DOMParser().parseFromString(html, 'text/html');
        pagina.querySelectorAll('script[type="module"][src], link[rel="modulepreload"], link[rel="stylesheet"]').forEach((el) => {
            const link = document.createElement('link');
            const estilo = el.rel === 'stylesheet';
            link.rel = estilo ? 'preload' : 'modulepreload';
            if (estilo) link.as = 'style';
            link.crossOrigin = '';
            link.href = el.getAttribute('src') || el.getAttribute('href');
            document.head.append(link);
        });
    } catch {
        // é só um adiantamento: sem ele, a página carrega normalmente no clique
    }
}

function initPrecarga() {
    document.querySelectorAll('a[href^="/estudos/"]').forEach((a) =>
        ['pointerenter', 'touchstart', 'focus'].forEach((e) => a.addEventListener(e, precarregarEstudos, { passive: true, once: true }))
    );
}

// ============================================
// Galeria: mostra a seção e o link do menu só quando existe foto publicada
// ============================================
async function initGaleria() {
    const secao = document.getElementById('galeria');
    if (!secao) return;
    // as animações da página recalculam a rolagem e cancelam o pulo do navegador até aqui
    if (location.hash === '#galeria') document.fonts.ready.then(() => secao.scrollIntoView({ behavior: 'instant' }));
    let albuns;
    try {
        albuns = await buscarAlbuns(true);
    } catch {
        return; // sem resposta, fica o aviso
    }
    if (!albuns.length) return;

    const eventos = el('ul', { class: 'mem-eventos' }, ...albuns.map(({ titulo, data, slug, total }) =>
        el('li', {}, el('a', { href: `/galeria/#/${slug}` },
            el('b', { class: 'grande' }, titulo),
            el('small', {}, `${dataPorExtenso(data)} · `, el('i', {}, contarFotos(total)))))));
    const todos = el('div', { class: 'acoes' }, el('a', { class: 'btn borda', href: '/galeria/' }, 'Ver todos os eventos'));
    secao.querySelector('.mem-base').replaceChildren(eventos, todos);
    ScrollTrigger.refresh();

    // As fotos do evento mais novo passam devagar por dentro das letras. Com o mouse (ou o Tab) em outro
    // evento, entram as fotos dele; ao sair da lista, volta o mais novo.
    const palavra = secao.querySelector('.mem-palavra');
    const fitas = [];
    const itens = [...eventos.children];
    let atual = 0;
    const mostrar = (i) => {
        atual = i;
        // se a fita ainda não carregou, a anterior continua até ela chegar
        if (fitas[i]) fitas.forEach((f, n) => f?.classList.toggle('ativa', n === i));
        itens.forEach((li, n) => li.classList.toggle('ativo', n === i));
    };
    const carregar = async (i) => {
        const { previas, capa } = albuns[i];
        let fita;
        try {
            fita = await fitaDeFotos(previas ?? [capa], palavra.offsetHeight);
        } catch {
            return;
        }
        const camada = el('span', { class: 'mem-fita', 'aria-hidden': 'true' }, 'Memórias');
        // em "em", para acompanhar a palavra quando a janela muda de tamanho
        const largura = fita.largura / parseFloat(getComputedStyle(palavra).fontSize);
        camada.style.setProperty('--fita', `${largura}em`);
        camada.style.setProperty('--tempo', `${(largura * 6).toFixed(1)}s`);
        camada.style.backgroundImage = `url("${fita.url}")`;
        palavra.append(camada);
        camada.getBoundingClientRect(); // para a entrada também ter transição
        fitas[i] = camada;
        if (i === atual) mostrar(i);
    };
    const encher = async () => {
        await carregar(0);
        mostrar(atual);
        // no celular não há mouse para trocar de evento, então as outras fotos nem são baixadas
        if (!matchMedia('(hover: hover)').matches) return;
        eventos.addEventListener('pointerover', (e) => {
            const i = itens.indexOf(e.target.closest('li'));
            if (i >= 0 && i !== atual) mostrar(i);
        });
        eventos.addEventListener('pointerleave', () => mostrar(0));
        eventos.addEventListener('focusin', (e) => mostrar(itens.indexOf(e.target.closest('li'))));
        eventos.addEventListener('focusout', () => mostrar(0));
        for (let i = 1; i < albuns.length; i++) await carregar(i);
    };
    // fora da tela, as fitas param
    new IntersectionObserver(([v]) => palavra.classList.toggle('correndo', v.isIntersecting)).observe(palavra);
    new IntersectionObserver((vistos, o) => {
        if (!vistos.some((v) => v.isIntersecting)) return;
        o.disconnect();
        encher();
    }, { rootMargin: '600px' }).observe(secao);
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
    };
    const sair = () => fecharJanela(modal, () => { modal.hidden = true; });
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
    initMenu();
    initNavAtiva();
    initContagem();
    initPrecarga();
    initEaster();
    initGaleria();
    initTemporada();
});
