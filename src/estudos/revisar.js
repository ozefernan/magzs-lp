// Revisão dos devocionais (#/revisar), para quem tem a permissão "devocionais": o que a galera escreveu
// para compartilhar só aparece para os outros depois de publicado aqui.
import { abasAdmin } from './admin.js';
import { tituloComAjuda } from './ajuda.js';
import { avisar, avisarErro, blocoFalha, ligarFalha } from './avisos.js';
import { confirmarNoBotao } from './confirmar.js';
import { buscarComMemoria, esquecer } from './memoria.js';
import { diaCurto, diaLocal, publicadoEm } from './mural.js';

export const buscarRevisao = (api) => buscarComMemoria('revisao', api.carregarRevisao);

const quem = (p, esc) => `<b>${esc(p.nome)}</b>${p.gcem ? ` · ${esc(p.gcem)}` : ''}`;

function pendente(p, esc) {
    const devocional = p.tipo === 'devocional';
    const onde = [p.sem_nome && 'sem o nome', p.so_gcem && `só para o GCEM ${esc(p.so_gcem)}`].filter(Boolean).join(', ');
    return `
        <article class="card rv-item" data-id="${p.id}">
            <span class="rot">${devocional ? 'Devocional para o MAG' : 'Trecho do diário'} · ${publicadoEm(p.criado_em)}</span>
            ${p.titulo ? `<h3 class="grande">${esc(p.titulo)}</h3>` : ''}
            ${p.passagem ? `<p class="rv-passagem">${esc(p.passagem)}</p>` : ''}
            <p class="f-texto">${esc(p.texto)}</p>
            ${p.pergunta ? `<p><b>Pergunta:</b> ${esc(p.pergunta)}</p>` : ''}
            <p class="f-quem">${quem(p, esc)}${onde ? ` · quer publicar ${onde}` : ''}</p>
            <label class="e-campo rv-recado" hidden><span>O que ajustar</span><textarea rows="3" maxlength="300" placeholder="A pessoa lê este recado no diário dela."></textarea></label>
            <div class="acoes">
                ${devocional ? `<label class="e-campo rv-dia"><span>Entra no ar em</span><input type="date" value="${diaLocal()}" min="${diaLocal()}" required></label>` : ''}
                <button class="btn" type="button" data-publicar>Publicar</button>
                <button class="btn borda" type="button" data-devolver>Pedir ajuste</button>
            </div>
        </article>`;
}

function respondida(p, esc) {
    const noAr = p.status === 'aprovado';
    return `
        <div class="rv-linha" data-id="${p.id}">
            <span><span class="dr-resumo">${esc(p.titulo || p.texto)}</span>
            <small>${esc(p.nome)} · ${noAr ? (p.no_ar > diaLocal() ? `entra no ar em ${diaCurto(p.no_ar)}` : `no ar desde ${diaCurto(p.no_ar)}`) : 'esperando ajuste'}</small></span>
            ${noAr ? '<button class="e-link-hoje" type="button" data-tirar>Tirar do ar</button>' : ''}
        </div>`;
}

export async function telaRevisar(ctx) {
    const { app, esc, estado, api, setCarregando, carregandoBotao, pararBotao } = ctx;
    const naTela = () => location.hash === '#/revisar';
    const abas = abasAdmin('Devocionais', estado.acesso);
    setCarregando(abas);
    let dados;
    let falha = '';
    try {
        dados = await buscarRevisao(api);
    } catch (erro) {
        falha = blocoFalha('Não foi possível carregar os textos.', erro);
    }
    // a pessoa pode ter saído da tela enquanto carregava
    if (!naTela()) return;
    app.innerHTML = `
        ${abas}
        <section class="e-topo-pagina col">
            <span class="tag">Administração</span>
            ${tituloComAjuda('Devocionais', 'lideranca', 'revisar')}
            <p class="lead">O que a galera quer compartilhar. Só aparece para os outros depois que você publicar.</p>
        </section>
        ${falha || '<div class="m-tela"><div class="rv-corpo"><section class="a-lista" id="pendentes" aria-label="Esperando resposta"></section><section class="rv-respondidas" id="respondidas"></section></div></div>'}`;
    if (falha) return ligarFalha(app, () => telaRevisar(ctx));

    const corpo = app.querySelector('.rv-corpo');
    const desenhar = () => {
        const { pendentes, respondidas } = dados;
        corpo.querySelector('#pendentes').innerHTML = pendentes.map((p) => pendente(p, esc)).join('') || `
            <div class="card tracejado e-vazio">
                <h2 class="grande">Tudo em dia</h2>
                <p>Quando alguém enviar um trecho ou um devocional, ele aparece aqui.</p>
            </div>`;
        corpo.querySelector('#respondidas').innerHTML = respondidas.length ? `<h2 class="e-secao-titulo">Já respondidos</h2>${respondidas.map((p) => respondida(p, esc)).join('')}` : '';
    };

    async function responder(botao, p, aprovar, opcoes, pronto) {
        carregandoBotao(botao, 'Só um instante…');
        try {
            await api.revisarPublicacao(p.id, p.atualizado_em, aprovar, opcoes);
        } catch (erro) {
            pararBotao(botao);
            esquecer('revisao');
            avisarErro(erro, { oque: 'Não foi possível responder.' });
            return;
        }
        esquecer('revisao');
        esquecer('publicacoes');
        avisar(pronto, { tipo: 'ok' });
        try {
            dados = await buscarRevisao(api);
            if (!naTela() || !corpo.isConnected) return;
            // só este texto sai: um recado começado em outro continua na tela
            const outros = [...corpo.querySelectorAll('.rv-recado:not([hidden]) textarea')].filter((t) => t.closest('[data-id]').dataset.id !== p.id && t.value);
            const recados = outros.map((t) => [t.closest('[data-id]').dataset.id, t.value]);
            desenhar();
            for (const [id, texto] of recados) {
                const recado = corpo.querySelector(`#pendentes [data-id="${id}"] .rv-recado`);
                if (recado) {
                    recado.hidden = false;
                    recado.querySelector('textarea').value = texto;
                }
            }
        } catch (erro) {
            avisarErro(erro, { oque: 'Sua resposta foi salva, mas a lista não atualizou.', repetir: () => naTela() && telaRevisar(ctx) });
        }
    }

    corpo.addEventListener('click', (e) => {
        const botao = e.target.closest('[data-publicar], [data-devolver], [data-tirar]');
        if (!botao) return;
        const item = botao.closest('[data-id]');
        const p = [...dados.pendentes, ...dados.respondidas].find(({ id }) => id === item.dataset.id);
        if ('publicar' in botao.dataset) {
            const dia = item.querySelector('input[type=date]');
            if (dia && !dia.reportValidity()) return;
            return responder(botao, p, true, { dia: dia?.value || null }, dia?.value > diaLocal() ? `Entra no ar em ${diaCurto(dia.value)}.` : 'Publicado para a galera.');
        }
        if ('tirar' in botao.dataset) {
            if (confirmarNoBotao(botao, 'Toque de novo para tirar')) responder(botao, p, false, {}, 'Saiu do ar.');
            return;
        }
        // o primeiro toque abre o recado; o segundo envia
        const recado = item.querySelector('.rv-recado');
        const campo = recado.querySelector('textarea');
        if (recado.hidden || !campo.value.trim()) {
            recado.hidden = false;
            botao.textContent = 'Enviar recado';
            campo.focus();
            return;
        }
        responder(botao, p, false, { recado: campo.value.trim() }, 'Recado enviado.');
    });
    desenhar();
}
