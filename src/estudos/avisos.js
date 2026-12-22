// Avisos flutuantes (toast) do MAG Hub. Falha de conexão ou do servidor aparece aqui;
// o que a pessoa precisa corrigir num campo continua no próprio formulário.
import { explicarErro } from './erros.js';

const DURACAO = 7000;
const MAXIMO = 3;
const abertos = new Map(); // chave -> { el, fechar }
let caixa = null;
let aoEntrarDeNovo = () => {};

/** O que fazer quando a pessoa toca em "Entrar" num aviso de sessão terminada */
export const iniciarAvisos = (entrarDeNovo) => { aoEntrarDeNovo = entrarDeNovo; };

/**
 * Mostra um aviso e devolve a função que fecha. Avisos com a mesma `chave` se substituem.
 * Com `acao` ({ rotulo, fazer }) ele fica até a pessoa decidir; sem ela, ou com `some`, sai sozinho.
 */
export function avisar(texto, { tipo = 'erro', acao = null, some = !acao, chave = texto } = {}) {
    abertos.get(chave)?.fechar();
    if (!caixa) {
        caixa = document.createElement('div');
        caixa.className = 'avisos';
        document.body.append(caixa);
    }
    const el = document.createElement('div');
    el.className = `aviso ${tipo}`;
    el.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');
    const frase = document.createElement('p');
    frase.textContent = texto;
    el.append(frase);

    let relogio;
    const fechar = () => {
        clearTimeout(relogio);
        el.remove();
        if (abertos.get(chave)?.el === el) abertos.delete(chave);
    };
    const botao = (rotulo, classe, fazer) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = classe;
        b.textContent = rotulo;
        b.addEventListener('click', () => {
            fechar();
            fazer?.();
        });
        el.append(b);
        return b;
    };
    if (acao) botao(acao.rotulo, 'aviso-acao', acao.fazer);
    botao('✕', 'aviso-fechar').setAttribute('aria-label', 'Fechar aviso');

    if (some) {
        const parar = () => clearTimeout(relogio);
        const contar = () => {
            parar();
            relogio = setTimeout(fechar, DURACAO);
        };
        for (const evento of ['pointerenter', 'focusin']) el.addEventListener(evento, parar);
        for (const evento of ['pointerleave', 'focusout']) el.addEventListener(evento, contar);
        contar();
    }
    abertos.set(chave, { el, fechar });
    while (abertos.size > MAXIMO) abertos.values().next().value.fechar();
    caixa.append(el);
    return fechar;
}

export const fecharAviso = (chave) => abertos.get(chave)?.fechar();
export const fecharAvisos = () => [...abertos.values()].forEach((a) => a.fechar());

/**
 * Aviso de uma falha; devolve a função que fecha. oque: "Não foi possível salvar."; repetir: refaz o pedido;
 * campo(texto): onde mostrar o que a pessoa corrige no formulário (sem ele, tudo vira aviso);
 * antesDeEntrar: o que a pessoa perderia ao entrar de novo.
 */
export function avisarErro(erro, { oque = '', repetir = null, campo = null, chave = oque || 'erro', antesDeEntrar = '' } = {}) {
    console.error(erro);
    const { tipo, texto } = explicarErro(erro);
    if (tipo === 'dado' && campo) return campo(texto);
    const acao = tipo === 'sessao'
        ? { rotulo: 'Entrar', fazer: () => aoEntrarDeNovo() }
        : repetir && ['rede', 'servidor', 'limite'].includes(tipo) && { rotulo: 'Tentar de novo', fazer: repetir };
    return avisar([oque, texto, tipo === 'sessao' && antesDeEntrar].filter(Boolean).join(' '), { acao: acao || null, chave });
}

/** Falha ao abrir uma tela: fica no lugar do conteúdo, com botão para tentar de novo */
export function blocoFalha(oque, erro) {
    console.error(erro);
    const { tipo, texto } = explicarErro(erro);
    const p = document.createElement('p');
    p.textContent = `${oque} ${texto}`;
    const botao = tipo === 'sessao' ? '<button class="btn" type="button" data-entrar>Entrar</button>'
        : tipo === 'permissao' ? ''
        : '<button class="btn" type="button" data-repetir>Tentar de novo</button>';
    return `
        <div class="card e-falha" role="alert">
            <p>${p.innerHTML}</p>
            ${botao}
        </div>`;
}

/** Liga o botão do blocoFalha que está dentro de `app` */
export function ligarFalha(app, repetir) {
    app.querySelector('[data-repetir]')?.addEventListener('click', repetir);
    app.querySelector('[data-entrar]')?.addEventListener('click', () => aoEntrarDeNovo());
}
