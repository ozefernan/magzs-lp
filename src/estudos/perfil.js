// Minha conta (#/perfil): cadastro do integrante. No primeiro acesso aparece como
// um passo de boas-vindas. Nome e aceite são obrigatórios; a
// liderança só vê o cadastro e o progresso de quem aceitou (regra garantida no banco).

import { abasLiberadas } from './admin.js';
import { mascarar, mascaraTelefone, mascaraData, mascaraInstagram, dataParaIso, isoParaData } from './mascaras.js';

// mesmos GCEMs (células) das inscrições do ACAMP 2K26
export const CELULAS = ['Asaph', 'Betel', 'MAG', 'Rhema', 'Teens', 'UFC'];
const CELULA_OPCOES = [...CELULAS, 'Outro', 'Ainda não participo'];
export const AREAS = ['Louvor', 'Mídia', 'Recepção', 'Teatro', 'Missões'];
export const TEMPOS_CG = ['Estou visitando', 'Menos de 1 ano', '1 a 3 anos', '3 a 5 anos', 'Mais de 5 anos', 'Desde criança'];

/** Idade em anos completos a partir de "AAAA-MM-DD" (null se vazio) */
export function idade(nascimento, hoje = new Date()) {
    if (!nascimento) return null;
    const [a, m, d] = nascimento.split('-').map(Number);
    const fezAniversario = hoje.getMonth() + 1 > m || (hoje.getMonth() + 1 === m && hoje.getDate() >= d);
    return hoje.getFullYear() - a - (fezAniversario ? 0 : 1);
}

// o que precisa estar preenchido para o cadastro contar como completo; áreas,
// Instagram e escola/profissão podem não se aplicar
const ESSENCIAIS = { nome: 'nome', nascimento: 'data de nascimento', whatsapp: 'WhatsApp', celula: 'GCEM', tempo_cg: 'tempo de CG' };

/** Nomes dos dados essenciais que ainda faltam no cadastro */
export const faltando = (perfil) => Object.keys(ESSENCIAIS).filter((c) => !perfil?.[c]).map((c) => ESSENCIAIS[c]);

const emLista = (itens) => itens.join(', ').replace(/, ([^,]*)$/, ' e $1');

// "Fazer depois" vale para o passo do primeiro acesso; o aviso no painel continua
const chaveDepois = (id) => `mag-cadastro-depois:${id}`;
export function mostrarPrimeiroPasso(estado) {
    try {
        return estado.perfilCarregado && !estado.perfil && !localStorage.getItem(chaveDepois(estado.usuario.id));
    } catch {
        return false; // sem localStorage não dá para lembrar do "depois": fica só o aviso
    }
}

/** Card do painel enquanto faltar algum dado essencial */
export function convitePerfil(perfil) {
    const falta = faltando(perfil);
    if (!falta.length) return '';
    return `
        <section class="card p-convite">
            <div class="col">
                <h2 class="grande">Complete seu cadastro</h2>
                <p>${perfil ? `Falta ${emLista(falta)}.` : 'Conte um pouco sobre você para a liderança do MAG te conhecer melhor. Leva um minuto.'}</p>
            </div>
            <a class="btn" href="#/perfil">Completar cadastro</a>
        </section>`;
}

/** Texto do formulário → linha da tabela (campos vazios viram null) */
function lerFormulario(form, email) {
    const f = new FormData(form);
    const texto = (nome) => f.get(nome)?.trim() || null;
    return {
        nome: texto('nome'),
        email: email || null,
        whatsapp: texto('whatsapp'),
        nascimento: dataParaIso(texto('nascimento')),
        celula: texto('celula'),
        tempo_cg: texto('tempo_cg'),
        atividade: texto('atividade'),
        areas: f.getAll('areas'),
        instagram: texto('instagram'),
        autoriza_lideranca: f.has('autoriza_lideranca'),
    };
}

/** Primeiro problema do formulário: [campo, mensagem], ou null se está tudo certo */
function validar(p, form) {
    if (!p.nome) return ['nome', 'Preencha o seu nome.'];
    const anos = idade(p.nascimento);
    if (form.nascimento.value && !(anos >= 0 && anos <= 110 && p.nascimento)) {
        return ['nascimento', 'Confira a data de nascimento: dia, mês e ano com 4 números.'];
    }
    if (p.whatsapp && p.whatsapp.replace(/\D/g, '').length < 10) return ['whatsapp', 'Confira o WhatsApp: use o DDD e o número.'];
    if (!p.autoriza_lideranca) return ['autoriza_lideranca', 'Para salvar o cadastro, marque o aceite.'];
    return null;
}

export function telaPerfil(ctx) {
    const { app, esc, estado, api, voltar, carregandoBotao, pararBotao, alertaErro } = ctx;
    if (!estado.perfilCarregado) {
        // não mostra o formulário vazio: salvar por cima apagaria o cadastro existente
        app.innerHTML = `${voltar()}
            <div class="card e-falha" role="alert">
                <p>Não foi possível carregar seu cadastro.</p>
                <button class="btn" type="button" id="recarregar">Tentar de novo</button>
            </div>`;
        const botao = app.querySelector('#recarregar');
        botao.addEventListener('click', async () => {
            carregandoBotao(botao, 'Carregando…');
            await ctx.recarregarPerfil();
            pararBotao(botao);
        });
        return;
    }
    const primeiroPasso = !estado.perfil;
    const salvo = estado.perfil ?? { nome: estado.usuario.name };
    const p = {
        ...salvo,
        email: estado.usuario.email,
        nascimento: isoParaData(salvo.nascimento),
        whatsapp: mascaraTelefone(salvo.whatsapp),
    };
    const campo = (nome, rotulo, extra = '', classe = '') => `
        <label class="e-campo ${classe}">
            <span>${rotulo}</span>
            <input name="${nome}" value="${esc(p[nome])}" ${extra}>
        </label>`;
    const lista = (nome, rotulo, opcoes) => `
        <label class="e-campo">
            <span>${rotulo}</span>
            <select name="${nome}">
                <option value="">Escolha</option>
                ${opcoes.map((o) => `<option ${o === p[nome] ? 'selected' : ''}>${o}</option>`).join('')}
            </select>
        </label>`;

    app.innerHTML = `
        ${voltar()}
        <section class="e-topo-pagina col">
            ${primeiroPasso ? `
            <span class="tag">Último passo</span>
            <h1 class="titulo">Complete seu <span class="o">cadastro</span></h1>
            <p class="lead">Sua conta está pronta. Agora conte um pouco sobre você. Só o nome e o aceite no fim são
            obrigatórios, e dá para mudar os dados depois em Minha conta.</p>` : `
            <span class="tag">Informações da conta</span>
            <h1 class="titulo">Minha <span class="o">conta</span></h1>
            <p class="lead">Seus dados no MAG. Mude quando precisar.</p>
            <p class="e-situacao" id="faltaPerfil"></p>`}
        </section>
        <form class="p-form" id="formPerfil" novalidate>
            <div class="p-colunas">
                <div class="card" role="group" aria-labelledby="tituloSobre">
                    <h2 class="grande" id="tituloSobre">Sobre você</h2>
                    <div class="p-campos">
                        ${campo('nome', 'Nome completo', 'type="text" autocomplete="name" maxlength="120" required', 'p-inteiro')}
                        ${campo('nascimento', 'Data de nascimento', 'type="text" inputmode="numeric" autocomplete="off" placeholder="dd/mm/aaaa"')}
                        ${campo('whatsapp', 'WhatsApp', 'type="tel" autocomplete="tel-national" placeholder="(11) 90000-0000"')}
                        ${campo('instagram', 'Instagram', 'type="text" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="seu.usuario"', 'p-arroba')}
                        ${campo('atividade', 'Escola, curso ou profissão', 'type="text" maxlength="120"')}
                        ${campo('email', 'E-mail da conta', 'type="email" readonly', 'p-inteiro')}
                    </div>
                </div>
                <div class="card" role="group" aria-labelledby="tituloMag">
                    <h2 class="grande" id="tituloMag">Você no MAG</h2>
                    ${lista('celula', 'GCEM', CELULA_OPCOES)}
                    ${lista('tempo_cg', 'Tempo de Comunidade da Graça', TEMPOS_CG)}
                    <div class="e-campo" role="group" aria-label="Áreas em que você serve">
                        <span>Áreas em que você serve</span>
                        <div class="p-chips">
                            ${AREAS.map((a) => `<label class="p-chip"><input type="checkbox" name="areas" value="${a}" ${p.areas?.includes(a) ? 'checked' : ''}><span>${a}</span></label>`).join('')}
                        </div>
                    </div>
                </div>
            </div>
            <label class="p-autoriza">
                <input type="checkbox" name="autoriza_lideranca" required ${p.autoriza_lideranca ? 'checked' : ''}>
                <span>Li e aceito que a liderança do MAG veja este cadastro e o meu progresso nos estudos. As respostas
                e anotações dos cadernos continuam só minhas.<span id="avisoMenor" hidden> Tenho menos de 18 anos, e meu
                pai, minha mãe ou responsável está de acordo.</span></span>
            </label>
            <p class="e-aviso erro" id="erroPerfil" role="alert" hidden></p>
            <p class="e-aviso ok" id="okPerfil" role="status" hidden>Alterações salvas.</p>
            <div class="acoes">
                <button class="btn" type="submit">${primeiroPasso ? 'Salvar e continuar' : 'Salvar alterações'}</button>
                ${primeiroPasso ? '<button class="btn borda" type="button" id="depois">Fazer depois</button>' : ''}
            </div>
            ${primeiroPasso ? '' : `
            <p class="p-apagar">Não quer mais compartilhar? <button type="button" class="e-link-hoje" id="apagar">Apagar meu cadastro</button></p>`}
        </form>
        ${primeiroPasso ? '' : `
        <section class="card p-tutoriais" aria-labelledby="tituloTutoriais">
            <div class="col">
                <h2 class="grande" id="tituloTutoriais">Tutoriais</h2>
                <p>Reveja como tudo funciona quando quiser.</p>
            </div>
            <div class="acoes">
                <button class="btn borda" type="button" data-tutorial="hub">Conhecer o Hub</button>
                ${abasLiberadas(estado.acesso).length ? '<button class="btn borda" type="button" data-tutorial="lideranca">Usar a liderança</button>' : ''}
            </div>
        </section>`}`;

    const form = app.querySelector('#formPerfil');
    const erro = app.querySelector('#erroPerfil');
    const ok = app.querySelector('#okPerfil');
    mascarar(form.whatsapp, mascaraTelefone);
    mascarar(form.nascimento, mascaraData);
    mascarar(form.instagram, mascaraInstagram);
    const avisoMenor = () => {
        const anos = idade(dataParaIso(form.nascimento.value));
        const trecho = app.querySelector('#avisoMenor');
        const maior = anos === null || anos >= 18;
        const mudou = trecho.hidden && !maior;
        trecho.hidden = maior;
        return mudou;
    };
    avisoMenor();
    const avisoFalta = () => {
        const el = app.querySelector('#faltaPerfil');
        const falta = faltando(estado.perfil);
        if (el) el.textContent = falta.length ? `Falta ${emLista(falta)}.` : 'Cadastro completo.';
    };
    avisoFalta();
    app.querySelector('#depois')?.addEventListener('click', () => {
        try {
            localStorage.setItem(chaveDepois(estado.usuario.id), '1');
        } catch {
            // sem localStorage o passo só não fica lembrado
        }
        location.hash = '#/';
    });
    app.querySelectorAll('[data-tutorial]').forEach((el) => el.addEventListener('click', () => ctx.abrirTutorial(el.dataset.tutorial)));
    // dois toques para apagar; o progresso e as anotações dos estudos ficam
    const apagar = app.querySelector('#apagar');
    apagar?.addEventListener('click', async () => {
        if (!apagar.dataset.confirmar) {
            apagar.dataset.confirmar = '1';
            apagar.textContent = 'Toque de novo para apagar. Seu progresso nos estudos continua salvo.';
            return;
        }
        apagar.disabled = true;
        try {
            await api.apagarPerfil(estado.usuario.id);
            estado.perfil = null;
            ctx.atualizarConta();
            location.hash = '#/';
        } catch (err) {
            apagar.disabled = false;
            alertaErro(err, { oque: 'Não foi possível apagar seu cadastro.', repetir: () => apagar.click() });
        }
    });
    form.addEventListener('input', (e) => {
        e.target.removeAttribute('aria-invalid');
        ok.hidden = true;
        // o texto do aceite mudou: a pessoa precisa aceitar de novo
        if (avisoMenor()) form.autoriza_lideranca.checked = false;
    });
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const dados = lerFormulario(form, estado.usuario.email);
        const problema = validar(dados, form);
        erro.hidden = !problema;
        ok.hidden = true;
        if (problema) {
            const [campoErrado, mensagem] = problema;
            erro.textContent = mensagem;
            form[campoErrado].setAttribute('aria-invalid', 'true');
            form[campoErrado].focus();
            return;
        }
        const botao = form.querySelector('[type=submit]');
        carregandoBotao(botao, 'Salvando…');
        try {
            await api.salvarPerfil(dados);
            estado.perfil = dados;
            ctx.atualizarConta();
            if (primeiroPasso) {
                location.hash = '#/';
                return;
            }
            avisoFalta();
            ok.hidden = false;
        } catch (err) {
            alertaErro(err, { oque: 'Não foi possível salvar seu cadastro.', repetir: () => form.requestSubmit() });
        } finally {
            pararBotao(botao);
        }
    });
}
