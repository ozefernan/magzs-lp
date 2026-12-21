/**
 * MAG Zona Sul • Marcando a Geração
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '@fontsource/anton/latin-400.css';
import '@fontsource/archivo/latin-400.css';
import '@fontsource/archivo/latin-600.css';
import '@fontsource/archivo/latin-800.css';
import '@fontsource/silkscreen/latin-400.css'; // só na temporada S.O.M do Chamado
import '@fontsource/space-mono/latin-700.css';
import './styles/main.css';

gsap.registerPlugin(ScrollTrigger);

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
// Loader e animações
// ============================================
function initLoader() {
    const loader = document.getElementById('loader');
    if (!loader) return;
    if (reduzirMovimento) {
        loader.remove();
        return;
    }
    gsap.timeline({ onComplete: () => loader.remove() })
        .to('.loader-progress', { width: '100%', duration: 0.7, ease: 'power2.inOut' })
        .to(loader, { opacity: 0, duration: 0.35 })
        .from('.entra', { y: 30, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out' }, '-=0.15');
}

function initReveal() {
    if (reduzirMovimento) return;
    gsap.utils.toArray('.rev').forEach((el) => {
        gsap.from(el, {
            y: 36,
            opacity: 0,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
    });
}

// ============================================
// Partículas leves no hero
// ============================================
function initParticulas() {
    const canvas = document.getElementById('particleCanvas');
    if (!canvas || reduzirMovimento) return;
    const ctx = canvas.getContext('2d');
    const cores = ['rgba(255,90,31,', 'rgba(124,196,255,'];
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
    initLoader();
    initReveal();
    initParticulas();
    initMenu();
    initNavAtiva();
    initContagem();
    initEaster();
});
