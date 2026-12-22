// Apresentação do primeiro acesso: uma janela curta que mostra as partes da barra.
// Dá para rever em Minha conta.
import { abasLiberadas } from './admin.js';
import { SECOES } from './navegacao.js';

const PASSOS = [
    ['inicio', 'Comece pelo Início', 'Aqui ficam a leitura de hoje, seus dias seguidos e o próximo MAG. Leu? Toque em “Marcar como lido”.'],
    ['estudos', 'Tudo para estudar', 'Os planos de leitura, como o 365 Dias com Jesus, e os cadernos do MAG. Suas respostas e anotações ficam salvas, e só você vê.'],
    ['estudos', 'Seu tempo com Deus', 'Em Estudos você também monta seu devocional com louvor, leitura e oração, e coloque no seu calendário.'],
    ['lideranca', 'Para quem lidera', 'As telas que o seu perfil pode abrir, como a lista de integrantes, ficam reunidas aqui.'],
];

/** Cada pessoa vê só as partes que aparecem na barra dela */
export const passosDe = (acesso) => PASSOS.filter(([secao]) => secao !== 'lideranca' || abasLiberadas(acesso).length);

const chave = (id) => `mag-apresentacao:${id}`;

/** Liga a janela; chamar uma vez. Retorna { abrir(estado), mostrarSeNova(estado) } */
export function iniciarApresentacao() {
    const janela = document.getElementById('janelaApresentacao');
    const arte = janela.querySelector('.n-arte');
    const [rotulo, titulo, texto] = janela.querySelector('.n-texto').children;
    const voltar = janela.querySelector('[data-voltar]');
    const avancar = janela.querySelector('[data-avancar]');
    let passos = [];
    let atual = 0;

    const icone = (secao, tamanho) =>
        `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SECOES[secao].icone}</svg>`;

    function desenhar() {
        const [secao, nome, frase] = passos[atual];
        arte.innerHTML = `
            <span class="n-icone">${icone(secao, 76)}</span>
            <span class="n-barra">${[...new Set(passos.map(([s]) => s))].map((s) => `
                <span class="${s === secao ? 'ativo' : ''}">${icone(s, 20)}${SECOES[s].nome}</span>`).join('')}
            </span>`;
        rotulo.textContent = `Conheça o MAG Hub · ${atual + 1} de ${passos.length}`;
        titulo.textContent = nome;
        texto.textContent = frase;
        voltar.hidden = atual === 0;
        avancar.textContent = atual === passos.length - 1 ? 'Começar' : 'Próximo';
    }

    const andar = (n) => {
        atual += n;
        if (atual >= passos.length) return janela.close();
        desenhar();
        if (voltar.hidden) avancar.focus(); // o botão que tinha o foco sumiu
    };
    voltar.addEventListener('click', () => andar(-1));
    avancar.addEventListener('click', () => andar(1));
    janela.querySelector('[data-fechar]').addEventListener('click', () => janela.close());

    function abrir({ acesso }) {
        passos = passosDe(acesso);
        atual = 0;
        desenhar();
        janela.showModal();
    }

    return {
        abrir,
        mostrarSeNova(estado) {
            if (janela.open) return;
            const minha = chave(estado.usuario.id);
            try {
                if (localStorage.getItem(minha)) return;
                // guarda ao abrir: fechar a página no meio também conta como vista
                localStorage.setItem(minha, '1');
            } catch {
                return; // sem localStorage ela apareceria toda vez
            }
            abrir(estado);
        },
    };
}
