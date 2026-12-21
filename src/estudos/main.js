import '../styles/estudos.css';
import * as api from './api.js';
import { estudos, buscarEstudo, totalItens } from './conteudo/index.js';

const app = document.getElementById('app');
const caixaUsuario = document.getElementById('usuario');
const nomeUsuario = document.getElementById('usuarioNome');

const estado = {
    usuario: null,
    inscricoes: {},
    progresso: {},
};

// ---------- Utilidades ----------

const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );

function mensagemErro(erro) {
    const codigo = erro?.code || '';
    const mapa = {
        invalid_credentials: 'E-mail ou senha incorretos.',
        user_already_exists: 'Já existe uma conta com esse e-mail. Tente entrar.',
        weak_password: 'Senha muito fraca. Use pelo menos 8 caracteres.',
        password_too_short: 'A senha precisa ter pelo menos 8 caracteres.',
        invalid_email: 'E-mail inválido.',
        rate_limited: 'Muitas tentativas. Espere um pouco e tente de novo.',
    };
    return mapa[codigo] || erro?.message || 'Algo deu errado. Tente novamente.';
}

function concluidos(slug) {
    return estado.progresso[slug] ?? new Set();
}

function percentual(estudo) {
    const total = totalItens(estudo);
    if (!total) return 0;
    return Math.round((concluidos(estudo.slug).size / total) * 100);
}

/** Dia do plano correspondente a hoje, contando a partir da data de início. */
function diaDeHoje(estudo) {
    const inicio = estado.inscricoes[estudo.slug];
    if (!inicio) return null;
    const [a, m, d] = inicio.split('-').map(Number);
    const hoje = new Date();
    const base = new Date(a, m - 1, d);
    const diff = Math.floor(
        (new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()) - base) / 86400000
    );
    return Math.min(Math.max(diff + 1, 1), totalItens(estudo) || 1);
}

function proximoPendente(estudo) {
    const feitos = concluidos(estudo.slug);
    return estudo.dias.find((d) => !feitos.has(String(d.dia)));
}

function setCarregando() {
    app.innerHTML = '<div class="e-loading"><span></span></div>';
}

// ---------- Telas: autenticação ----------

function telaLogin(modo = 'entrar', aviso = '') {
    caixaUsuario.hidden = true;
    const titulos = {
        entrar: ['Entrar', 'Acesse seus estudos e continue de onde parou.'],
        cadastrar: ['Criar conta', 'Crie sua conta para salvar seu progresso.'],
        esqueci: ['Recuperar senha', 'Enviaremos um link para você criar uma nova senha.'],
    };
    const [titulo, sub] = titulos[modo];

    app.innerHTML = `
        <section class="e-auth">
            <div class="e-auth-intro">
                <span class="e-tag">Área de Estudos</span>
                <h1 class="e-title">Cresça na <span class="e-hl">Palavra</span> com o MAG</h1>
                <p class="e-lead">Planos de leitura e estudos para adolescentes e jovens da
                Comunidade da Graça Zona Sul. Seu progresso fica salvo na sua conta,
                em qualquer aparelho.</p>
            </div>
            <form class="e-card e-auth-form" id="formAuth" novalidate>
                <h2>${titulo}</h2>
                <p class="e-muted">${sub}</p>
                ${aviso ? `<p class="e-alert e-alert-ok">${esc(aviso)}</p>` : ''}
                <p class="e-alert e-alert-erro" id="erroAuth" hidden></p>
                ${modo === 'cadastrar' ? `
                <label class="e-field">
                    <span>Nome</span>
                    <input name="nome" type="text" autocomplete="name" required>
                </label>` : ''}
                <label class="e-field">
                    <span>E-mail</span>
                    <input name="email" type="email" autocomplete="email" required>
                </label>
                ${modo !== 'esqueci' ? `
                <label class="e-field">
                    <span>Senha</span>
                    <input name="senha" type="password" minlength="8"
                        autocomplete="${modo === 'cadastrar' ? 'new-password' : 'current-password'}" required>
                </label>` : ''}
                <button class="e-btn e-btn-primary e-btn-block" type="submit">
                    ${modo === 'entrar' ? 'Entrar' : modo === 'cadastrar' ? 'Criar conta' : 'Enviar link'}
                </button>
                ${modo !== 'esqueci' ? `
                <div class="e-divider"><span>ou</span></div>
                <button class="e-btn e-btn-outline e-btn-block" type="button" id="botaoGoogle">
                    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
                    Continuar com Google
                </button>` : ''}
                <div class="e-auth-links">
                    ${modo === 'entrar' ? `
                        <a href="#" data-modo="cadastrar">Não tem conta? <strong>Criar conta</strong></a>
                        <a href="#" data-modo="esqueci">Esqueci minha senha</a>` : ''}
                    ${modo !== 'entrar' ? `<a href="#" data-modo="entrar">Já tenho conta. <strong>Entrar</strong></a>` : ''}
                </div>
            </form>
        </section>`;

    app.querySelectorAll('[data-modo]').forEach((a) =>
        a.addEventListener('click', (e) => {
            e.preventDefault();
            telaLogin(a.dataset.modo);
        })
    );

    app.querySelector('#botaoGoogle')?.addEventListener('click', async () => {
        try {
            await api.entrarComGoogle();
        } catch (erro) {
            mostrarErro(mensagemErro(erro));
        }
    });

    const form = app.querySelector('#formAuth');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const dados = Object.fromEntries(new FormData(form));
        const botao = form.querySelector('[type=submit]');
        if (!form.checkValidity()) {
            mostrarErro(
                modo === 'cadastrar' && dados.senha?.length < 8
                    ? 'A senha precisa ter pelo menos 8 caracteres.'
                    : 'Preencha todos os campos corretamente.'
            );
            return;
        }
        botao.disabled = true;
        try {
            if (modo === 'entrar') {
                estado.usuario = await api.entrar(dados.email.trim(), dados.senha);
                await iniciarAreaLogada();
            } else if (modo === 'cadastrar') {
                estado.usuario = await api.cadastrar(dados.nome.trim(), dados.email.trim(), dados.senha);
                await iniciarAreaLogada();
            } else {
                await api.pedirNovaSenha(dados.email.trim());
                telaLogin('entrar', 'Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha.');
            }
        } catch (erro) {
            mostrarErro(mensagemErro(erro));
        } finally {
            botao.disabled = false;
        }
    });

    function mostrarErro(texto) {
        const caixa = app.querySelector('#erroAuth');
        caixa.textContent = texto;
        caixa.hidden = false;
    }
}

function telaNovaSenha(token) {
    caixaUsuario.hidden = true;
    app.innerHTML = `
        <section class="e-auth e-auth-single">
            <form class="e-card e-auth-form" id="formSenha" novalidate>
                <h2>Nova senha</h2>
                <p class="e-muted">Escolha uma nova senha com pelo menos 8 caracteres.</p>
                <p class="e-alert e-alert-erro" id="erroSenha" hidden></p>
                <label class="e-field">
                    <span>Nova senha</span>
                    <input name="senha" type="password" minlength="8" autocomplete="new-password" required>
                </label>
                <button class="e-btn e-btn-primary e-btn-block" type="submit">Salvar senha</button>
            </form>
        </section>`;
    const form = app.querySelector('#formSenha');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const senha = new FormData(form).get('senha');
        const erro = app.querySelector('#erroSenha');
        if (senha.length < 8) {
            erro.textContent = 'A senha precisa ter pelo menos 8 caracteres.';
            erro.hidden = false;
            return;
        }
        try {
            await api.definirNovaSenha(token, senha);
            history.replaceState(null, '', '/estudos/');
            telaLogin('entrar', 'Senha alterada! Agora é só entrar.');
        } catch (err) {
            erro.textContent = mensagemErro(err);
            erro.hidden = false;
        }
    });
}

// ---------- Telas: área logada ----------

function telaPainel() {
    const primeiroNome = (estado.usuario?.name || '').split(' ')[0];
    app.innerHTML = `
        <section class="e-hero">
            <span class="e-tag">Área de Estudos</span>
            <h1 class="e-title">Olá${primeiroNome ? `, <span class="e-hl">${esc(primeiroNome)}</span>` : ''}!</h1>
            <p class="e-lead">Escolha um estudo para começar ou continue de onde parou.</p>
        </section>
        <section class="e-grid">
            ${estudos.map(cardEstudo).join('')}
        </section>`;
}

function cardEstudo(estudo) {
    const total = totalItens(estudo);
    const disponivel = total > 0;
    const iniciado = Boolean(estado.inscricoes[estudo.slug]);
    const pct = percentual(estudo);
    const rotulo = !disponivel ? 'Em breve' : iniciado ? 'Continuar' : 'Começar';
    return `
        <a class="e-card e-study ${disponivel ? '' : 'is-soon'}" href="#/${esc(estudo.slug)}">
            <div class="e-study-top">
                <span class="e-chip">${estudo.tipo === 'plano-leitura' ? 'Plano de leitura' : 'Estudo'}</span>
                ${disponivel ? `<span class="e-muted">${total} dias</span>` : '<span class="e-chip e-chip-soon">Em breve</span>'}
            </div>
            <h3>${esc(estudo.titulo)}</h3>
            <p class="e-muted">${esc(estudo.descricao)}</p>
            ${iniciado && disponivel ? `
                <div class="e-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
                    <div class="e-progress-bar" style="width:${pct}%"></div>
                </div>
                <span class="e-muted e-small">${concluidos(estudo.slug).size} de ${total} dias · ${pct}%</span>` : ''}
            <span class="e-study-cta">${rotulo} →</span>
        </a>`;
}

function telaEstudo(estudo) {
    const total = totalItens(estudo);
    const iniciado = Boolean(estado.inscricoes[estudo.slug]);

    if (!total) {
        app.innerHTML = `
            ${voltar()}
            <section class="e-hero">
                <span class="e-tag">Plano de leitura</span>
                <h1 class="e-title">${esc(estudo.titulo)}</h1>
                <p class="e-lead">${esc(estudo.descricao)}</p>
            </section>
            <div class="e-card e-empty">
                <h3>Em breve</h3>
                <p class="e-muted">O plano está sendo preparado pela liderança do MAG.
                Assim que for publicado, ele aparece aqui e você já pode começar.</p>
            </div>`;
        return;
    }

    if (!iniciado) {
        app.innerHTML = `
            ${voltar()}
            <section class="e-hero">
                <span class="e-tag">Plano de leitura · ${total} dias</span>
                <h1 class="e-title">${esc(estudo.titulo)}</h1>
                <p class="e-lead">${esc(estudo.descricao)}</p>
                <button class="e-btn e-btn-primary" id="botaoComecar" type="button">Começar hoje</button>
            </section>
            <section class="e-days">${estudo.dias.map((d) => linhaDia(estudo, d, null, true)).join('')}</section>`;
        app.querySelector('#botaoComecar').addEventListener('click', async (e) => {
            e.currentTarget.disabled = true;
            try {
                estado.inscricoes[estudo.slug] = await api.iniciarEstudo(estudo.slug);
                telaEstudo(estudo);
            } catch (erro) {
                e.currentTarget.disabled = false;
                alertaErro(erro);
            }
        });
        return;
    }

    const hoje = diaDeHoje(estudo);
    const proximo = proximoPendente(estudo);
    const pct = percentual(estudo);
    const feitos = concluidos(estudo.slug).size;
    const atrasados = estudo.dias.filter(
        (d) => d.dia < hoje && !concluidos(estudo.slug).has(String(d.dia))
    ).length;

    app.innerHTML = `
        ${voltar()}
        <section class="e-hero">
            <span class="e-tag">Plano de leitura · Dia ${hoje} de ${total}</span>
            <h1 class="e-title">${esc(estudo.titulo)}</h1>
            <div class="e-stats">
                <div><strong>${pct}%</strong><span>concluído</span></div>
                <div><strong>${feitos}</strong><span>dias lidos</span></div>
                <div><strong>${atrasados}</strong><span>${atrasados === 1 ? 'dia atrasado' : 'dias atrasados'}</span></div>
            </div>
            <div class="e-progress e-progress-lg"><div class="e-progress-bar" style="width:${pct}%"></div></div>
        </section>
        ${proximo ? `
        <section class="e-card e-today">
            <span class="e-chip">${proximo.dia === hoje ? 'Leitura de hoje' : proximo.dia < hoje ? 'Continue daqui' : 'Adiantado'}</span>
            <h2>Dia ${proximo.dia}${proximo.titulo ? ` · ${esc(proximo.titulo)}` : ''}</h2>
            <p class="e-readings">${proximo.leituras.map(esc).join(' · ')}</p>
            ${proximo.reflexao ? `<p class="e-muted">${esc(proximo.reflexao)}</p>` : ''}
            <button class="e-btn e-btn-primary" type="button" data-marcar="${proximo.dia}">Marcar como lido</button>
        </section>` : `
        <section class="e-card e-today e-done">
            <h2>Plano concluído! 🎉</h2>
            <p class="e-muted">Você leu todos os ${total} dias. Que a Palavra continue marcando sua vida.</p>
        </section>`}
        <section class="e-days" id="listaDias">
            ${estudo.dias.map((d) => linhaDia(estudo, d, hoje)).join('')}
        </section>`;

    app.querySelectorAll('[data-marcar]').forEach((el) =>
        el.addEventListener('click', () => alternar(estudo, el.dataset.marcar, true))
    );
    app.querySelectorAll('.e-day input[type=checkbox]').forEach((el) =>
        el.addEventListener('change', () => alternar(estudo, el.value, el.checked))
    );

}

function linhaDia(estudo, d, hoje, somenteLeitura = false) {
    const feito = concluidos(estudo.slug).has(String(d.dia));
    const classes = ['e-day', feito && 'is-done', d.dia === hoje && 'is-today'].filter(Boolean).join(' ');
    return `
        <label class="${classes}">
            ${somenteLeitura ? '<span class="e-day-dot"></span>' : `<input type="checkbox" value="${d.dia}" ${feito ? 'checked' : ''}>`}
            <span class="e-day-num">Dia ${d.dia}</span>
            <span class="e-day-body">
                ${d.titulo ? `<strong>${esc(d.titulo)}</strong>` : ''}
                <span>${d.leituras.map(esc).join(' · ')}</span>
            </span>
        </label>`;
}

async function alternar(estudo, item, concluido) {
    const conjunto = (estado.progresso[estudo.slug] ??= new Set());
    const chave = String(item);
    const anterior = conjunto.has(chave);
    concluido ? conjunto.add(chave) : conjunto.delete(chave);
    telaEstudo(estudo);
    try {
        await api.marcarItem(estudo.slug, chave, concluido);
    } catch (erro) {
        anterior ? conjunto.add(chave) : conjunto.delete(chave);
        telaEstudo(estudo);
        alertaErro(erro);
    }
}

function voltar() {
    return '<a class="e-back" href="#/">← Meus estudos</a>';
}

function alertaErro(erro) {
    const aviso = document.createElement('div');
    aviso.className = 'e-toast';
    aviso.textContent = `Não foi possível salvar: ${mensagemErro(erro)}`;
    document.body.appendChild(aviso);
    setTimeout(() => aviso.remove(), 5000);
}

// ---------- Roteamento ----------

function rotear() {
    if (!estado.usuario) return telaLogin();
    const slug = location.hash.replace(/^#\/?/, '');
    const estudo = slug && buscarEstudo(slug);
    window.scrollTo({ top: 0 });
    if (estudo) telaEstudo(estudo);
    else telaPainel();
}

async function iniciarAreaLogada() {
    caixaUsuario.hidden = false;
    nomeUsuario.textContent = estado.usuario?.name || estado.usuario?.email || '';
    setCarregando();
    try {
        Object.assign(estado, await api.carregarProgresso());
    } catch (erro) {
        console.error(erro);
        alertaErro(erro);
    }
    rotear();
}

document.getElementById('botaoSair').addEventListener('click', async () => {
    await api.sair().catch(() => {});
    Object.assign(estado, { usuario: null, inscricoes: {}, progresso: {} });
    history.replaceState(null, '', '/estudos/');
    telaLogin();
});

window.addEventListener('hashchange', rotear);

(async function iniciar() {
    const token = new URLSearchParams(location.search).get('token');
    if (token) return telaNovaSenha(token);
    estado.usuario = await api.sessaoAtual();
    if (estado.usuario) await iniciarAreaLogada();
    else telaLogin();
})();
