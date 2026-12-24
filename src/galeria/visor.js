// Mosaico de fotos e foto em tela cheia (setas, teclado e deslizar o dedo).
import { fecharJanela, ligarJanela } from '../janela.js';
import { el } from './comum.js';

const botao = (classe, nome, sinal) => el('button', { type: 'button', class: classe, 'aria-label': nome }, sinal);

function criarVisor() {
    const img = el('img', { alt: '' });
    const conta = el('span', { class: 'visor-conta' });
    const legenda = el('span');
    const visor = el('dialog', { class: 'visor', 'aria-label': 'Foto ampliada' },
        el('div', { class: 'visor-foto' }, img),
        el('div', { class: 'visor-barra' },
            el('p', { 'aria-live': 'polite' }, conta, ' ', legenda),
            botao('anterior', 'Foto anterior', '←'),
            botao('proxima', 'Próxima foto', '→'),
            botao('fechar', 'Fechar', '✕')));
    document.body.append(visor);
    let fotos = [];
    let titulo = '';
    let atual = 0;

    const mostrar = (i) => {
        atual = (i + fotos.length) % fotos.length;
        const foto = fotos[atual];
        img.removeAttribute('src'); // não deixa a foto anterior na tela enquanto a nova carrega
        img.width = foto.largura;
        img.height = foto.altura;
        img.style.backgroundImage = `url("${foto.mini}")`;
        img.alt = `Foto ${atual + 1} de ${titulo}`;
        img.src = foto.src;
        conta.textContent = `${atual + 1} / ${fotos.length}`;
        legenda.textContent = titulo;
        new Image().src = fotos[(atual + 1) % fotos.length].src; // adianta a próxima
    };

    visor.querySelector('.anterior').addEventListener('click', () => mostrar(atual - 1));
    visor.querySelector('.proxima').addEventListener('click', () => mostrar(atual + 1));
    visor.querySelector('.fechar').addEventListener('click', () => fecharJanela(visor));
    visor.addEventListener('click', (e) => { if (e.target.classList.contains('visor-foto')) fecharJanela(visor); });
    ligarJanela(visor);
    visor.addEventListener('close', () => document.body.classList.remove('travado'));
    visor.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') mostrar(atual - 1);
        if (e.key === 'ArrowRight') mostrar(atual + 1);
    });

    let inicio = null;
    visor.addEventListener('touchstart', (e) => {
        // com dois dedos a pessoa está dando zoom
        inicio = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    }, { passive: true });
    visor.addEventListener('touchend', (e) => {
        if (!inicio || window.visualViewport?.scale > 1.05) return;
        const dx = e.changedTouches[0].clientX - inicio.x;
        const dy = e.changedTouches[0].clientY - inicio.y;
        inicio = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) mostrar(atual + (dx < 0 ? 1 : -1));
    }, { passive: true });

    return {
        abrir(album, i) {
            ({ fotos, titulo } = album);
            mostrar(i);
            document.body.classList.add('travado');
            visor.showModal();
        },
        fechar() {
            visor.close();
            document.body.classList.remove('travado'); // o evento close pode demorar durante a troca de tela
        },
    };
}

let visor;
export const fecharVisor = () => visor?.fechar();

export function mosaico(album) {
    visor ??= criarVisor();
    return el('ul', { class: 'mosaico', 'aria-label': `Fotos de ${album.titulo}` }, ...album.fotos.map((foto, i) => {
        const img = el('img', { alt: '', loading: 'lazy', decoding: 'async', width: foto.largura, height: foto.altura, src: foto.mini });
        const ampliar = el('button', { type: 'button', 'aria-label': `Ampliar foto ${i + 1}` }, img);
        ampliar.addEventListener('click', () => visor.abrir(album, i));
        const item = el('li', {}, ampliar);
        item.style.setProperty('--r', (foto.largura / foto.altura).toFixed(4));
        return item;
    }));
}
