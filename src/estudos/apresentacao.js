// Tutoriais em janela, no “?” ao lado do título (ajuda.js): o Hub, a tela Devocional e, para quem lidera, cada tela
// da liderança. Só o do Hub aparece sozinho, uma vez por conta, no primeiro acesso.
import { fecharJanela, ligarJanela } from '../janela.js';
import { FUNCIONALIDADES, PAPEIS, pode } from './acesso.js';
import { abasLiberadas, OPCOES } from './admin.js';
import { PARTILHA_LIGADA } from './partilha-ligada.js';
import { SECOES } from './navegacao.js';

/** Primeiro acesso: só o que a pessoa precisa para começar a ler e a escrever */
export const passosDoHub = () => [
    { id: 'inicio', titulo: 'Comece pelo Início', texto: 'Aqui ficam a leitura de hoje e os avisos do MAG. Leu? Toque em “Marcar como lido”.' },
    { id: 'devocionais', titulo: 'Escreva o que aprendeu', texto: 'Em Devocional fica o seu diário, que só você lê. O plano inteiro e os cadernos estão em Estudos.' },
];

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
            'Toque em um nome da lista para ver o contato e o progresso nos estudos. As anotações da pessoa não aparecem.',
            ...(gcem ? ['Use os dados só para cuidar da galera, sem compartilhar fora da liderança.'] : ['Troque de GCEM no campo do alto da tela.']),
        ],
    }),
    integrantes: ({ papel }) => ({
        titulo: 'Integrantes',
        itens: [
            'Toque em um nome para ver o contato e o progresso nos estudos. As anotações da pessoa não aparecem.',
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
            'Escreva o título e a mensagem e veja na prévia como o aviso vai aparecer.',
            'Modelo, fundo, foto, link e prazo ficam em “Mais opções”.',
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
        <strong>O que Deus falou comigo hoje?</strong>
        <span class="n-mini-campo">Escreva aqui…</span>
        <span class="mais">Quero mais perguntas</span>`,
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
        itens: ['No card “Meu diário”, toque em “Escrever”: a página já vem com a leitura do dia.', 'No 365, cada dia tem “Escrever sobre esta leitura”.', 'Salva sozinho. Para reler, toque em “Abrir meu diário”.'],
    },
    {
        id: 'perguntas', titulo: 'Uma pergunta só', texto: 'Responda em poucas linhas o que Deus falou com você.',
        itens: ['Quer ir mais fundo? Toque em “Quero mais perguntas”.', 'O que você já escreveu continua lá.'],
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
    },
    devocional: {
        rotulo: 'Como funciona',
        passos: passosDoDevocional,
    },
    lideranca: {
        rotulo: 'Tutorial da liderança',
        passos: passosDaLideranca,
    },
};

// Quem já viu o do Hub fica na conta, junto das anotações da pessoa (não mudar o nome nem o campo).
// O aparelho guarda uma cópia para não consultar toda vez: '2' já está na conta, '1' ainda não.
const NA_CONTA = 'tutoriais';
const CAMPO = 'hub';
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
        // a barra é a do Hub ou, no tutorial da liderança, as telas liberadas
        const miniatura = tutorial === TUTORIAIS.devocional && MINIATURAS[passo.id];
        const partes = miniatura ? [] : (tutorial === TUTORIAIS.hub ? Object.keys(SECOES).map((id) => ({ id })) : passos).filter(({ id }) => id !== 'lideranca');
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

    async function guardarNaConta(chave) {
        guardarNoAparelho(chave, '1');
        try {
            await api.salvarAnotacao(NA_CONTA, CAMPO, new Date().toISOString());
            guardarNoAparelho(chave, '2');
        } catch (erro) {
            console.error(erro); // tenta de novo na próxima visita
        }
    }

    return {
        abrir,
        /**
         * Primeira vez da conta no Início: abre o tutorial do Hub.
         * tela(): endereço da tela atual; pronta: promessa de que a troca de tela terminou.
         */
        async mostrarSeNova(tela, estado, pronta) {
            const { usuario } = estado;
            if (tela()) return;
            const chave = `mag-apresentacao:${usuario.id}`;
            const noAparelho = lerAparelho(chave);
            if (noAparelho === '2' || cuidando.has(chave)) return;
            cuidando.add(chave);
            if (noAparelho) return guardarNaConta(chave);
            let vistos;
            try {
                [vistos] = await Promise.all([api.carregarAnotacoes(usuario.id, NA_CONTA), pronta]);
            } catch (erro) {
                console.error(erro);
            }
            if (vistos?.[CAMPO]) return guardarNoAparelho(chave, '2');
            // sem resposta não dá para saber se é a primeira vez; ou a pessoa já foi para outra tela
            if (!vistos || estado.usuario !== usuario || tela() || document.querySelector('dialog[open]')) {
                cuidando.delete(chave);
                return;
            }
            abrir('hub', estado);
            // guarda ao abrir: fechar a página no meio também conta como visto
            guardarNaConta(chave);
        },
    };
}
