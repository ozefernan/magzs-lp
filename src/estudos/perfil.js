// Cadastro do integrante (#/perfil). Só o nome é obrigatório; a liderança
// só vê o cadastro e o progresso de quem autoriza (regra garantida no banco).

// mesmas células (GCEMs) das inscrições do ACAMP 2K26
export const CELULAS = ['Asaph', 'Betel', 'MAG', 'Rhema', 'Teens', 'UFC'];
const CELULA_OPCOES = [...CELULAS, 'Outra', 'Ainda não participo'];
export const AREAS = ['Louvor', 'Mídia', 'Recepção', 'Teatro', 'Missões'];
export const TEMPOS_CG = ['Estou visitando', 'Menos de 1 ano', '1 a 3 anos', '3 a 5 anos', 'Mais de 5 anos', 'Desde criança'];

/** Idade em anos completos a partir de "AAAA-MM-DD" (null se vazio) */
export function idade(nascimento, hoje = new Date()) {
    if (!nascimento) return null;
    const [a, m, d] = nascimento.split('-').map(Number);
    const fezAniversario = hoje.getMonth() + 1 > m || (hoje.getMonth() + 1 === m && hoje.getDate() >= d);
    return hoje.getFullYear() - a - (fezAniversario ? 0 : 1);
}

/** Card do painel para quem ainda não preencheu o cadastro */
export function convitePerfil() {
    return `
        <section class="card p-convite">
            <div class="col">
                <h2 class="grande">Complete seu cadastro</h2>
                <p>Conte um pouco sobre você para a liderança do MAG te conhecer melhor. Leva um minuto.</p>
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
        nascimento: texto('nascimento'),
        celula: texto('celula'),
        tempo_cg: texto('tempo_cg'),
        atividade: texto('atividade'),
        areas: f.getAll('areas'),
        instagram: texto('instagram')?.replace(/^@+/, '') || null,
        autoriza_lideranca: f.has('autoriza_lideranca'),
    };
}

function validar(p) {
    if (!p.nome) return 'Preencha o seu nome.';
    const digitos = (p.whatsapp || '').replace(/\D/g, '').length;
    if (p.whatsapp && (digitos < 10 || digitos > 13)) return 'Confira o WhatsApp: use o DDD e o número.';
    const anos = idade(p.nascimento);
    if (anos !== null && !(anos >= 0 && anos <= 110)) return 'Confira a data de nascimento.';
    if (p.instagram && !/^[\w.]+$/.test(p.instagram)) return 'Confira o Instagram: só o nome de usuário, sem o link.';
    return null;
}

export function telaPerfil(ctx) {
    const { app, esc, estado, api, voltar, carregandoBotao, pararBotao, mensagemErro } = ctx;
    const p = estado.perfil ?? { nome: estado.usuario.name };
    const campo = (nome, rotulo, extra = '') => `
        <label class="e-campo">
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
            <span class="tag">Seu cadastro</span>
            <h1 class="titulo">Meu <span class="o">perfil</span></h1>
            <p class="lead">Só o nome é obrigatório. Preencha o que quiser e mude quando precisar.</p>
        </section>
        <form class="p-form" id="formPerfil" novalidate>
            <fieldset class="card">
                <legend class="grande">Sobre você</legend>
                <div class="p-campos">
                    ${campo('nome', 'Nome completo', 'type="text" autocomplete="name" maxlength="120" required')}
                    ${campo('nascimento', 'Data de nascimento', 'type="date" autocomplete="bday"')}
                    ${campo('whatsapp', 'WhatsApp', 'type="tel" autocomplete="tel-national" inputmode="tel" maxlength="20" placeholder="(11) 90000-0000"')}
                    ${campo('instagram', 'Instagram', 'type="text" autocapitalize="none" spellcheck="false" maxlength="60" placeholder="seu.usuario"')}
                    ${campo('atividade', 'Escola, curso ou profissão', 'type="text" maxlength="120"')}
                </div>
                <p class="e-situacao">Conta: ${esc(estado.usuario.email)}</p>
            </fieldset>
            <fieldset class="card">
                <legend class="grande">Você no MAG</legend>
                <div class="p-campos">
                    ${lista('celula', 'Célula', CELULA_OPCOES)}
                    ${lista('tempo_cg', 'Tempo de Comunidade da Graça', TEMPOS_CG)}
                </div>
                <div class="e-campo" role="group" aria-label="Áreas em que você serve">
                    <span>Áreas em que você serve</span>
                    <div class="p-chips">
                        ${AREAS.map((a) => `<label class="p-chip"><input type="checkbox" name="areas" value="${a}" ${p.areas?.includes(a) ? 'checked' : ''}><span>${a}</span></label>`).join('')}
                    </div>
                </div>
            </fieldset>
            <fieldset class="card">
                <legend class="grande">Quem pode ver</legend>
                <label class="p-autoriza">
                    <input type="checkbox" name="autoriza_lideranca" ${p.autoriza_lideranca ? 'checked' : ''}>
                    <span>Autorizo a liderança do MAG a ver este cadastro e o meu progresso nos estudos.</span>
                </label>
                <p>As respostas e anotações que você escreve nos cadernos continuam só suas. Você pode desmarcar quando
                quiser, e a liderança deixa de ver na hora.</p>
                <p id="avisoMenor" hidden><b>Tem menos de 18 anos?</b> Converse com seu pai, sua mãe ou responsável antes de autorizar.</p>
            </fieldset>
            <p class="e-aviso erro" id="erroPerfil" role="alert" hidden></p>
            <p class="e-aviso ok" id="okPerfil" role="status" hidden>Cadastro salvo.</p>
            <button class="btn" type="submit">Salvar cadastro</button>
        </form>`;

    const form = app.querySelector('#formPerfil');
    const erro = app.querySelector('#erroPerfil');
    const ok = app.querySelector('#okPerfil');
    const avisoMenor = () => {
        const anos = idade(form.nascimento.value);
        app.querySelector('#avisoMenor').hidden = anos === null || anos >= 18;
    };
    avisoMenor();
    form.addEventListener('input', () => {
        ok.hidden = true;
        avisoMenor();
    });
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const dados = lerFormulario(form, estado.usuario.email);
        // data incompleta: o navegador entrega vazio, então confere antes
        const problema = form.nascimento.validity.badInput ? 'Confira a data de nascimento.' : validar(dados);
        erro.hidden = !problema;
        ok.hidden = true;
        if (problema) {
            erro.textContent = problema;
            return;
        }
        const botao = form.querySelector('[type=submit]');
        carregandoBotao(botao, 'Salvando…');
        try {
            await api.salvarPerfil(dados);
            estado.perfil = dados;
            ok.hidden = false;
        } catch (err) {
            erro.textContent = mensagemErro(err);
            erro.hidden = false;
        } finally {
            pararBotao(botao);
        }
    });
}
