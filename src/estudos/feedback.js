// Feedback sobre a área de estudos: botão flutuante com formulário para todos
// e a lista (#/feedbacks) só para quem tem essa permissão. No banco, os outros só enviam.
import { tituloComAjuda } from './ajuda.js';
import { abasAdmin } from './admin.js';
import { blocoFalha, ligarFalha } from './avisos.js';
import { mensagemErro } from './erros.js';
import { buscarComMemoria, esquecer } from './memoria.js';

const TIPOS = {
    sugestao: 'O que quero ver mais',
    opiniao: 'O que achei do MAG Hub',
    problema: 'Algo não funcionou',
};

/** Liga o botão flutuante; chamar uma vez. Retorna { limpar } para usar ao sair da conta. */
export function iniciarFeedback(ctx) {
    const { api, estado, carregandoBotao, pararBotao } = ctx;
    const janela = document.getElementById('janelaFeedback');
    const form = janela.querySelector('form');
    const erro = janela.querySelector('#erroFeedback');
    const obrigado = janela.querySelector('#okFeedback');

    form.elements.tipo.innerHTML = Object.entries(TIPOS)
        .map(([valor, nome]) => `<option value="${valor}">${nome}</option>`)
        .join('');

    const mostrarErro = (texto) => {
        erro.textContent = texto;
        erro.hidden = !texto;
    };
    const limpar = () => {
        form.reset();
        mostrarErro('');
        form.hidden = false;
        obrigado.hidden = true;
        if (janela.open) janela.close();
    };

    document.getElementById('botaoFeedback').addEventListener('click', () => {
        // depois de um envio, abre de novo com o formulário vazio; sem envio, mantém o rascunho
        if (!obrigado.hidden) limpar();
        janela.showModal();
    });
    janela.querySelectorAll('[data-fechar]').forEach((el) => el.addEventListener('click', () => janela.close()));
    janela.addEventListener('click', (e) => {
        if (e.target === janela) janela.close();
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const texto = form.elements.texto.value.trim();
        if (!texto) {
            mostrarErro('Escreva sua mensagem antes de enviar.');
            form.elements.texto.focus();
            return;
        }
        mostrarErro('');
        const botao = form.querySelector('[type=submit]');
        const usuario = estado.usuario;
        const nome = (estado.perfil?.nome || usuario.name || usuario.email || 'Sem nome').slice(0, 120);
        carregandoBotao(botao, 'Enviando…');
        try {
            await api.enviarFeedback({ nome, tipo: form.elements.tipo.value, texto });
            esquecer('feedbacks');
            // a pessoa pode ter saído da conta durante o envio
            if (estado.usuario !== usuario) return;
            form.reset();
            form.hidden = true;
            obrigado.hidden = false;
            obrigado.querySelector('button').focus();
        } catch (err) {
            // dentro da janela: um aviso flutuante ficaria atrás dela, sem poder ser tocado
            console.error(err);
            mostrarErro(`Não foi possível enviar. ${mensagemErro(err)} Sua mensagem continua aqui.`);
        } finally {
            pararBotao(botao);
        }
    });

    return { limpar };
}

function cardFeedback(f, esc) {
    const data = new Date(f.criado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    return `
        <article class="card f-item">
            <span class="rot">${esc(TIPOS[f.tipo] ?? f.tipo)}</span>
            <p class="f-texto">${esc(f.texto)}</p>
            <p class="f-quem"><b>${esc(f.nome)}</b> · ${esc(data)}</p>
        </article>`;
}

export const buscarFeedbacks = (api) => buscarComMemoria('feedbacks', api.carregarFeedbacks);

export async function telaFeedbacks(ctx) {
    const { app, esc, estado, api, setCarregando } = ctx;
    const abas = abasAdmin('Feedbacks', estado.acesso);
    setCarregando(abas);
    let lista = [];
    let falha = '';
    try {
        lista = await buscarFeedbacks(api);
    } catch (erro) {
        falha = blocoFalha('Não foi possível carregar os feedbacks.', erro);
    }
    // a pessoa pode ter saído da tela enquanto carregava
    if (location.hash !== '#/feedbacks') return;

    app.innerHTML = `
        ${abas}
        <section class="e-topo-pagina col">
            <span class="tag">Administração</span>
            ${tituloComAjuda('Feedbacks', 'lideranca', 'feedbacks')}
            <p class="lead">O que a galera achou do MAG Hub e o que quer ver mais. Os mais novos vêm primeiro.</p>
        </section>
        ${falha ? falha : lista.length ? `
        <label class="e-campo f-filtro"><span>Assunto</span>
            <select id="assunto">
                <option value="">Todos (${lista.length})</option>
                ${Object.entries(TIPOS).map(([valor, nome]) => `<option value="${valor}">${nome} (${lista.filter((f) => f.tipo === valor).length})</option>`).join('')}
            </select>
        </label>
        <section class="a-lista" id="lista" aria-label="Feedbacks"></section>` : `
        <div class="card tracejado e-vazio">
            <h2 class="grande">Nenhum feedback ainda</h2>
            <p>Quando alguém enviar pelo botão "Feedback", aparece aqui.</p>
        </div>`}`;

    ligarFalha(app, () => telaFeedbacks(ctx));
    const assunto = app.querySelector('#assunto');
    if (!assunto) return;
    const desenhar = () => {
        app.querySelector('#lista').innerHTML =
            lista.filter((f) => !assunto.value || f.tipo === assunto.value).map((f) => cardFeedback(f, esc)).join('') ||
            '<p class="e-situacao">Nenhum feedback com esse assunto.</p>';
    };
    assunto.addEventListener('change', desenhar);
    desenhar();
}
