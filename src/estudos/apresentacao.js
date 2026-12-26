// Tutoriais em janela: as partes do Hub no primeiro acesso, a tela Devocional e, para quem lidera, o que dá para
// fazer em cada tela da liderança. Cada um aparece sozinho uma vez por conta; dá para rever no “?” ao lado do título (ajuda.js).
import { fecharJanela, ligarJanela } from '../janela.js';
import { FUNCIONALIDADES, PAPEIS, pode } from './acesso.js';
import { abasLiberadas, OPCOES } from './admin.js';
import { PARTILHA_LIGADA } from './partilha-ligada.js';
import { secaoDa, SECOES } from './navegacao.js';

const PARTES = [
    { id: 'inicio', titulo: 'Comece pelo Início', texto: 'Aqui você encontra os avisos do MAG, a leitura de hoje e o próximo encontro. Leu? Toque em “Marcar como lido”.' },
    { id: 'mural', titulo: 'O que está rolando', texto: 'No mural ficam os eventos e os recados da liderança. O mais importante também aparece no Início.' },
    { id: 'estudos', titulo: 'Tudo para estudar', texto: 'Os planos de leitura, como o 365 Dias com Jesus, com seus dias seguidos, e os cadernos do MAG. Suas respostas e anotações ficam salvas, e só você vê.' },
    { id: 'devocionais', titulo: 'Seu tempo com Deus', texto: 'Escreva no seu diário, que só você lê, e coloque seu devocional no calendário.' },
    { id: 'lideranca', titulo: 'Para quem lidera', texto: 'As telas que o seu perfil pode abrir, como a lista de integrantes, ficam reunidas aqui.' },
];

/** Cada pessoa vê só as partes que aparecem na barra dela */
export const passosDoHub = (acesso) => PARTES.filter(({ id }) => id !== 'lideranca' || abasLiberadas(acesso).length);

const emLista = (nomes) => nomes.join(', ').replace(/, ([^,]*)$/, ' e $1');

/** O que o perfil da pessoa permite */
function boasVindas(acesso) {
    const { papel, gcem } = acesso;
    if (papel === 'master') {
        return {
            titulo: 'Você é Master',
            texto: 'Você vê todas as telas e é a única pessoa que muda o acesso dos outros. Os outros perfis são:',
            itens: ['Admin: vê tudo, menos a tela de Acessos.', 'Líder: vê só as telas que você liberar, como os integrantes do próprio GCEM.', 'Integrante: não vê a liderança, a não ser que você libere alguma tela.'],
        };
    }
    // "Master" é um nome só de quem tem esse perfil; para os outros, é o suporte
    const pedir = 'Precisa de algo além disso? Fale com o suporte.';
    if (papel === 'admin') {
        return {
            titulo: 'Você é Admin',
            texto: 'Você vê todas as telas da liderança, com os integrantes de todos os GCEMs.',
            itens: ['Só a tela de Acessos fica de fora. Quem muda o perfil das pessoas é o suporte.', pedir],
        };
    }
    const nomes = Object.keys(FUNCIONALIDADES)
        .filter((f) => pode(acesso, f))
        .map((f) => FUNCIONALIDADES[f] + (f === 'integrantes' && gcem ? ` do GCEM ${gcem}` : ''));
    return {
        titulo: papel === 'lider' ? `Você é ${PAPEIS.lider}` : 'Você ajuda a liderança',
        texto: `Você tem acesso a: ${emLista(nomes)}.`,
        itens: [pedir],
    };
}

const TELAS = {
    gcem: ({ gcem }) => ({
        titulo: gcem ? `Seu GCEM, o ${gcem}` : 'Painel do GCEM',
        itens: [
            'Depois de cada encontro, marque quem veio. Dá para corrigir quando precisar.',
            'Quem falta em dois encontros seguidos ou vem pela primeira vez aparece em “Quem precisa de um oi”.',
            'Já conversou? Toque em “Já falei” e a pessoa sai da lista. Os outros líderes do GCEM também veem.',
            ...(gcem ? [] : ['Troque de GCEM no campo do alto da tela.']),
        ],
    }),
    integrantes: ({ papel, gcem }) => ({
        titulo: 'Integrantes',
        itens: [
            `Toque em um nome ${gcem ? `do GCEM ${gcem} ` : ''}para ver o contato e o progresso nos estudos. As anotações da pessoa não aparecem.`,
            'Ordene por “Mais tempo sem atividade” para saber com quem conversar.',
            'Veja os próximos aniversários e leve todos para o seu calendário.',
            papel === 'master'
                ? 'Vincule a inscrição do acampamento à conta, depois de confirmar o e-mail com a pessoa.'
                : 'Use os dados só para cuidar da galera, sem compartilhar fora da liderança.',
        ],
    }),
    feedbacks: () => ({
        titulo: 'Feedbacks',
        itens: [
            'Leia o que a galera envia pelo botão “Feedback”, com o nome de quem mandou.',
            'Os mais novos vêm primeiro. Filtre por assunto para achar ideias ou problemas.',
        ],
    }),
    fotos: () => ({
        titulo: 'Fotos',
        itens: [
            'Crie o evento com nome e data. Depois, abra o evento na lista e toque em “Enviar fotos”. Dá para escolher várias de uma vez.',
            'As fotos aparecem para todo mundo na galeria do site em até 1 minuto.',
            'Publique só fotos de quem autorizou o uso da imagem. Para menores, quem autoriza são os responsáveis.',
        ],
    }),
    avisos: () => ({
        titulo: 'Avisos',
        itens: [
            'Escolha o modelo e o fundo, escreva o aviso e veja ao lado como ele vai aparecer.',
            'O aviso sai do mural sozinho depois do último dia que você escolher.',
            'Só um aviso fica em destaque no Início. Marcar outro troca o destaque.',
            'Toque em um aviso da lista para editar ou apagar.',
        ],
    }),
    revisar: () => ({
        titulo: 'Devocionais',
        itens: [
            'Leia os trechos e os devocionais que a galera enviou. Nada aparece para os outros antes de você publicar.',
            'No devocional, escolha o dia em que ele entra no ar.',
            'Precisa mudar algo? Escreva um recado e devolva. A pessoa corrige e envia de novo.',
            'Confira se o texto não expõe ninguém. O diário de cada pessoa continua só dela.',
        ],
    }),
    acessos: () => ({
        titulo: 'Acessos',
        itens: [
            'Busque a pessoa e escolha o perfil. Admin vê tudo, menos esta tela.',
            'Para Líder ou Integrante, marque só as telas de que a pessoa precisa.',
            'Em “Vê integrantes de”, escolha um GCEM ou todos.',
            'A mudança vale na próxima vez que a pessoa abrir o Hub.',
        ],
    }),
};

/** Boas-vindas do perfil e um passo para cada tela que a pessoa pode abrir */
export const passosDaLideranca = (acesso) => [
    { id: 'lideranca', ...boasVindas(acesso) },
    ...abasLiberadas(acesso).map(([, , , id]) => ({ id, ...TELAS[id](acesso) })),
];

// miniaturas do que a pessoa vai achar na tela Devocional; sem barra, que parecia outro menu do Hub
const MINIATURAS = {
    diario: `
        <span class="rot">Meu diário · só você lê</span>
        <strong>O que Deus falou com você hoje?</strong>
        <span class="n-mini-acoes"><span class="n-mini-btn">Escrever</span><span class="n-mini-btn borda">Abrir meu diário</span></span>`,
    perguntas: `
        <span class="n-mini-modos"><span class="ativo">Rápido</span><span>Guiado</span><span>Em branco</span></span>
        <span class="n-mini-campo">O que Deus falou com você hoje?</span>`,
    trecho: `
        <span class="n-mini-campo">Deus me chamou para confiar.</span>
        <span class="n-mini-btn">Compartilhar um trecho</span>`,
    autor: `
        <span class="rot">Devocional do MAG</span>
        <strong>Escreva para a galera</strong>
        <span class="mais">Começar →</span>`,
};

export const passosDoDevocional = () => [
    {
        id: 'diario', titulo: 'Um diário só seu', texto: 'Escreva o que Deus falou com você. Ninguém mais lê, nem a liderança.',
        itens: ['Nesta tela, no card “Meu diário”, toque em “Escrever”.', 'No 365, cada dia tem “Escrever sobre esta leitura”.', 'Salva sozinho. Para reler, toque em “Abrir meu diário”.'],
    },
    {
        id: 'perguntas', titulo: 'Não sabe como começar?', texto: 'Escolha um jeito de escrever. Dá para trocar no meio, sem perder nada.',
        itens: ['Rápido: uma pergunta só.', 'Guiado: quatro perguntas, do texto até a prática.', 'Em branco: escreva do seu jeito.'],
    },
    ...(PARTILHA_LIGADA ? passosDaPartilha : []),
];

const passosDaPartilha = [
    {
        id: 'trecho', titulo: 'Compartilhe se quiser', texto: 'Algo que você escreveu pode ajudar outra pessoa. Só vai o trecho que você escolher.',
        itens: ['Na página do diário, toque em “Compartilhar um trecho”.', 'Dá para enviar sem o seu nome ou só para o seu GCEM.', 'A liderança lê antes de aparecer para a galera.'],
    },
    {
        id: 'autor', titulo: 'Um devocional para todos', texto: 'Aqui você lê os devocionais escritos pela galera e também pode escrever o seu.',
        itens: ['Leu um? Responda à pergunta dele no seu diário.', 'Para escrever, dê um título, escolha a passagem e envie.', 'A liderança lê e escolhe o dia de publicar.'],
    },
];

const TUTORIAIS = {
    hub: {
        rotulo: 'Conheça o MAG Hub',
        passos: passosDoHub,
        campo: () => 'hub',
        chave: ({ usuario }) => `mag-apresentacao:${usuario.id}`,
    },
    devocional: {
        rotulo: 'Como funciona',
        passos: passosDoDevocional,
        campo: () => 'devocional',
        chave: ({ usuario }) => `mag-tutorial-devocional:${usuario.id}`,
    },
    lideranca: {
        rotulo: 'Tutorial da liderança',
        passos: passosDaLideranca,
        // quem muda de perfil passa a ver outras telas: o tutorial aparece de novo
        campo: ({ acesso }) => `lideranca:${acesso.papel}`,
        chave: ({ usuario, acesso }) => `mag-tutorial-lideranca:${usuario.id}:${acesso.papel}`,
    },
};

// O que a pessoa já viu fica na conta, junto das anotações dela (não mudar o nome nem os campos).
// O aparelho guarda uma cópia para não consultar toda vez: '2' já está na conta, '1' ainda não.
const NA_CONTA = 'tutoriais';
const lerAparelho = (chave) => {
    try {
        return localStorage.getItem(chave);
    } catch {
        return null;
    }
};
const guardarNoAparelho = (chave, valor) => {
    try {
        localStorage.setItem(chave, valor);
    } catch {
        // sem localStorage vale só o que está na conta
    }
};

// os textos falam em tocar; com mouse, vira clicar
const comMouse = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const adaptar = (frase = '') => (comMouse() ? frase.replaceAll('Toque em', 'Clique em').replaceAll('toque em', 'clique em') : frase);

const calmo = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const parteDe = (id) => (SECOES[id] ? [SECOES[id].nome, SECOES[id].icone] : [FUNCIONALIDADES[id] ?? { gcem: 'GCEM', revisar: 'Devocionais', acessos: 'Acessos' }[id], OPCOES[id][2]]);

/** Liga a janela; chamar uma vez. Retorna { abrir(qual, estado, passo), mostrarSeNova(tela, estado, pronta) } */
export function iniciarApresentacao(api) {
    const janela = document.getElementById('janelaApresentacao');
    const arte = janela.querySelector('.n-arte');
    const [rotulo, titulo, texto, itens] = janela.querySelector('.n-texto').children;
    const voltar = janela.querySelector('[data-voltar]');
    const avancar = janela.querySelector('[data-avancar]');
    let tutorial = TUTORIAIS.hub;
    let passos = [];
    let atual = 0;
    let crescer; // animação da altura da janela
    const cuidando = new Set(); // consultas em andamento e tutoriais já resolvidos nesta visita

    const icone = (id, tamanho) =>
        `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${parteDe(id)[1]}</svg>`;

    function desenhar() {
        const passo = passos[atual];
        // no tutorial da liderança, a barra são as telas liberadas
        const miniatura = tutorial === TUTORIAIS.devocional && MINIATURAS[passo.id];
        const partes = miniatura ? [] : passos.filter(({ id }) => tutorial !== TUTORIAIS.lideranca || id !== 'lideranca');
        arte.classList.toggle('n-sozinho', partes.length <= 1);
        arte.innerHTML = `
            ${miniatura ? `<span class="n-icone n-mini">${miniatura}</span>` : `<span class="n-icone">${icone(passo.id, 76)}</span>`}
            ${partes.length > 1 ? `
            <span class="n-barra">${partes.map(({ id }) => `
                <span class="${id === passo.id ? 'ativo' : ''}">${icone(id, 20)}${parteDe(id)[0]}</span>`).join('')}
            </span>` : ''}`;
        rotulo.textContent = `${tutorial.rotulo} · ${atual + 1} de ${passos.length}`;
        titulo.textContent = passo.titulo;
        texto.textContent = adaptar(passo.texto);
        texto.hidden = !passo.texto;
        itens.replaceChildren(...(passo.itens ?? []).map((frase) => {
            const li = document.createElement('li');
            li.textContent = adaptar(frase);
            return li;
        }));
        itens.hidden = !passo.itens;
        voltar.classList.toggle('n-fora', atual === 0);
        avancar.textContent = atual === passos.length - 1 ? 'Começar' : 'Próximo';
        janela.scrollTop = 0;
    }

    // onde a bolinha roxa está agora, mesmo no meio do caminho
    function lugarDaBolinha() {
        const ativo = arte.querySelector('.n-barra .ativo');
        if (!ativo) return null;
        const { m41, m42 } = new DOMMatrix(getComputedStyle(ativo, '::before').transform);
        return { x: ativo.offsetLeft + m41, y: ativo.offsetTop + m42 };
    }

    // o conteúdo antigo sai enquanto o novo entra, para a janela não piscar vazia
    function copiar(el) {
        const copia = el.cloneNode(true);
        const [pai, { offsetLeft, offsetTop, offsetWidth }] = [el.parentElement, el];
        copia.classList.add('n-saindo');
        copia.style.cssText = `left: ${offsetLeft}px; top: ${offsetTop}px; width: ${offsetWidth}px`;
        copia.removeAttribute('aria-live');
        copia.querySelectorAll('[id]').forEach((filho) => filho.removeAttribute('id'));
        copia.setAttribute('aria-hidden', 'true');
        return (sentido) => {
            pai.append(copia);
            copia.animate([{}, { opacity: 0, transform: calmo() ? 'none' : `translateX(${sentido * -32}px)` }], { duration: 120, easing: 'ease-out', fill: 'forwards' })
                .finished.finally(() => copia.remove());
        };
    }

    /** O conteúdo novo entra do lado para onde a pessoa anda (1 avança, -1 volta), a bolinha desliza até a etapa e a janela acompanha a altura */
    function animarTroca(sentido, antes) {
        const entrar = (el, distancia, atraso = 0) =>
            el.animate([{ opacity: 0, transform: calmo() ? 'none' : `translateX(${sentido * distancia}px)` }, {}], {
                duration: calmo() ? 200 : 380,
                delay: calmo() ? 0 : atraso,
                easing: 'cubic-bezier(.2, .8, .2, 1)',
                fill: 'backwards',
            });
        entrar(arte.querySelector('.n-icone'), 72, 50);
        [titulo, texto, ...itens.children].forEach((el, i) => entrar(el, 40, 90 + i * 40));
        if (calmo()) return;
        crescer?.cancel(); // com toques rápidos, mede a altura final e não a do meio do caminho
        const altura = janela.offsetHeight;
        if (altura !== antes.altura) crescer = janela.animate([{ height: `${antes.altura}px` }, { height: `${altura}px` }], { duration: 300, easing: 'cubic-bezier(.2, .7, .2, 1)' });
        const ativo = arte.querySelector('.n-barra .ativo');
        if (!ativo) return;
        const de = antes.bolinha
            ? { transform: `translate(${antes.bolinha.x - ativo.offsetLeft}px, ${antes.bolinha.y - ativo.offsetTop}px)` }
            : { opacity: 0, transform: 'scale(.6)' };
        ativo.animate([de, {}], { pseudoElement: '::before', duration: 380, easing: 'cubic-bezier(.2, .7, .2, 1)' });
    }

    const andar = (n) => {
        if (atual + n >= passos.length) return fecharJanela(janela);
        atual += n;
        janela.classList.remove('n-chegando'); // o ícone salta só quando a janela aparece
        const antes = { bolinha: lugarDaBolinha(), altura: janela.offsetHeight };
        const saida = [arte.querySelector('.n-icone'), titulo.parentElement].map(copiar);
        desenhar();
        saida.forEach((sair) => sair(n));
        animarTroca(n, antes);
        if (atual === 0) avancar.focus(); // o botão que tinha o foco sumiu
    };
    voltar.addEventListener('click', () => andar(-1));
    avancar.addEventListener('click', () => andar(1));
    ligarJanela(janela);

    function abrir(qual, { acesso }, passo = '') {
        tutorial = TUTORIAIS[qual];
        passos = tutorial.passos(acesso);
        atual = Math.max(0, passos.findIndex(({ id }) => id === passo));
        janela.classList.toggle('n-detalhada', qual !== 'hub');
        janela.classList.add('n-chegando');
        desenhar();
        janela.showModal();
    }

    async function guardarNaConta(campo, chave) {
        guardarNoAparelho(chave, '1');
        try {
            await api.salvarAnotacao(NA_CONTA, campo, new Date().toISOString());
            guardarNoAparelho(chave, '2');
        } catch (erro) {
            console.error(erro); // tenta de novo na próxima visita
        }
    }

    return {
        abrir,
        /**
         * Primeira vez da conta no Início, na tela Devocional ou em qualquer tela da liderança: abre o tutorial dela.
         * tela(): endereço da tela atual; pronta: promessa de que a troca de tela terminou.
         */
        async mostrarSeNova(tela, estado, pronta) {
            const { usuario } = estado;
            const slug = tela();
            // o do Devocional só na entrada: em cima de uma página do diário ele atrapalharia
            const qual = slug === 'devocionais' ? 'devocional' : { inicio: 'hub', lideranca: 'lideranca' }[secaoDa(slug)];
            if (!qual) return;
            const chave = TUTORIAIS[qual].chave(estado);
            const campo = TUTORIAIS[qual].campo(estado);
            const noAparelho = lerAparelho(chave);
            if (noAparelho === '2' || cuidando.has(chave)) return;
            cuidando.add(chave);
            if (noAparelho) return guardarNaConta(campo, chave);
            let vistos;
            try {
                [vistos] = await Promise.all([api.carregarAnotacoes(usuario.id, NA_CONTA), pronta]);
            } catch (erro) {
                console.error(erro);
            }
            if (vistos?.[campo]) return guardarNoAparelho(chave, '2');
            // sem resposta não dá para saber se é a primeira vez; ou a pessoa já foi para outra tela
            if (!vistos || estado.usuario !== usuario || tela() !== slug || document.querySelector('dialog[open]')) {
                cuidando.delete(chave);
                return;
            }
            abrir(qual, estado);
            // guarda ao abrir: fechar a página no meio também conta como visto
            guardarNaConta(campo, chave);
        },
    };
}
