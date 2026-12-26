import { createClient } from '@neon/neon-js';
import { NEON_DATABASE_URL, SCHEMA } from './config.js';
import { comPrazo, ErroClaro, explicarErro, insistir } from './erros.js';
import { SEM_ACESSO } from './acesso.js';
import { GALERIA } from '../galeria/comum.js';

export const client = createClient(NEON_DATABASE_URL);
const db = () => client.schema(SCHEMA);

// ---------- Autenticação ----------

/** Conta aberta neste aparelho, ou null. Sem conexão dá erro: não é o mesmo que estar fora da conta */
export async function sessaoAtual() {
    try {
        const { data } = await insistir(() => client.auth.getSession());
        return data?.session ? data.user : null;
    } catch (erro) {
        if (explicarErro(erro).tipo === 'sessao' || erro?.status === 401) return null;
        throw erro;
    }
}

export async function entrar(email, senha) {
    const { data } = await insistir(() => client.auth.signIn.email({ email, password: senha }));
    return data?.user;
}

export async function cadastrar(nome, email, senha) {
    const { data } = await client.auth.signUp.email({ name: nome, email, password: senha });
    return data?.user;
}

export async function entrarComGoogle() {
    await client.auth.signIn.social({
        provider: 'google',
        callbackURL: `${location.origin}/estudos/`,
    });
}

export async function sair() {
    await client.auth.signOut();
}

export async function pedirNovaSenha(email) {
    await client.auth.requestPasswordReset({
        email,
        redirectTo: `${location.origin}/estudos/`,
    });
}

export async function definirNovaSenha(token, novaSenha) {
    await client.auth.resetPassword({ token, newPassword: novaSenha });
}

// ---------- Progresso ----------

function checar({ data, error }) {
    if (error) throw Object.assign(new Error(error.message || 'Erro ao falar com o servidor'), { code: error.code });
    return data;
}

/** Leitura do banco: insiste uma vez se a conexão falhar */
const ler = (consulta) => insistir(async () => checar(await consulta()));

/** Gravação que pode ser repetida sem duplicar nada */
const gravar = async (consulta) => checar(await comPrazo(consulta));

/** Retorna { inscricoes: {slug: iniciado_em}, progresso: {slug: Set(itens)} } */
export async function carregarProgresso(userId) {
    // filtra pelo próprio usuário: admins também podem ler o progresso dos outros
    const [insc, prog] = await Promise.all([
        ler(() => db().from('inscricoes').select('estudo, iniciado_em').eq('user_id', userId)),
        ler(() => db().from('progresso').select('estudo, item').eq('user_id', userId)),
    ]);
    const inscricoes = {};
    for (const r of insc) inscricoes[r.estudo] = r.iniciado_em;
    const progresso = {};
    for (const r of prog) (progresso[r.estudo] ??= new Set()).add(r.item);
    return { inscricoes, progresso };
}

export async function iniciarEstudo(slug, userId) {
    const res = await comPrazo(db().from('inscricoes').insert({ estudo: slug }).select('iniciado_em'));
    // já existe: a primeira tentativa chegou ao banco, mas a resposta se perdeu na conexão
    const linhas = res.error?.code === '23505'
        ? await ler(() => db().from('inscricoes').select('iniciado_em').eq('user_id', userId).eq('estudo', slug))
        : checar(res);
    return linhas?.[0]?.iniciado_em;
}

export async function marcarItem(slug, item, concluido) {
    if (concluido) {
        await gravar(db().from('progresso').upsert({ estudo: slug, item: String(item) }, { ignoreDuplicates: true }));
    } else {
        await gravar(db().from('progresso').delete().eq('estudo', slug).eq('item', String(item)));
    }
}

// ---------- Anotações (respostas e notas pessoais dos cadernos) ----------

/** Retorna { campo: texto } das anotações do usuário nesse estudo */
export async function carregarAnotacoes(userId, slug) {
    const linhas = await ler(() => db().from('anotacoes').select('campo, texto').eq('user_id', userId).eq('estudo', slug));
    return Object.fromEntries(linhas.map((r) => [r.campo, r.texto]));
}

export async function salvarAnotacao(slug, campo, texto) {
    await gravar(
        db()
            .from('anotacoes')
            .upsert(
                { estudo: slug, campo, texto, atualizado_em: new Date().toISOString() },
                { onConflict: 'user_id,estudo,campo' }
            )
    );
}

// ---------- Cadastro e liderança ----------

const CAMPOS_PERFIL = 'nome, email, whatsapp, nascimento, celula, tempo_cg, atividade, areas, instagram, autoriza_lideranca';

/** Retorna { perfil: cadastro da pessoa ou null, acesso: { papel, permissoes, gcem } } */
export async function carregarPerfil(userId) {
    const [perfil, acesso] = await Promise.all([
        ler(() => db().from('perfis').select(CAMPOS_PERFIL).eq('user_id', userId)),
        ler(() => db().from('acessos').select('papel, permissoes, gcem').eq('user_id', userId)),
    ]);
    return { perfil: perfil[0] ?? null, acesso: acesso[0] ?? SEM_ACESSO };
}

export async function salvarPerfil(dados) {
    await gravar(
        db()
            .from('perfis')
            .upsert({ ...dados, atualizado_em: new Date().toISOString() }, { onConflict: 'user_id' })
    );
}

/** Apaga só o cadastro; sem ele a liderança também deixa de ver o progresso */
export async function apagarPerfil(userId) {
    checar(await db().from('perfis').delete().eq('user_id', userId));
}

/** Só para a liderança (o banco limita ao GCEM liberado para a pessoa): cadastros autorizados, o resumo do progresso e os pré-cadastros */
export async function carregarIntegrantes() {
    const [perfis, resumo, pre] = await Promise.all([
        // o filtro tira o cadastro do próprio admin quando ele não autorizou
        ler(() => db().from('perfis').select(`user_id, ${CAMPOS_PERFIL}`).eq('autoriza_lideranca', true)),
        ler(() => db().from('resumo_progresso').select('user_id, estudo, feitos, ultimo_em')),
        ler(() => db().from('pre_cadastros').select('id, nome, celula, nascimento, whatsapp, user_id')),
    ]);
    return { perfis, resumo, preCadastros: pre };
}

/** Só o master: liga um pré-cadastro a uma conta; conta null desfaz */
export async function vincularConta(preCadastro, conta) {
    checar(await db().rpc('vincular_conta', { pre_cadastro: preCadastro, conta }));
}

// ---------- Painel do líder ----------

/** Do último ano: { presencas: [{ dia, pessoa, veio }], contatos: [{ pessoa, tipo, dia }] } */
export async function carregarPainel(gcem) {
    return ler(() => db().rpc('painel_gcem', { grupo: gcem }));
}

/** Grava o encontro inteiro; sem ninguém em vieram, apaga o encontro */
export async function salvarPresenca(gcem, dia, vieram, faltaram) {
    await gravar(db().rpc('salvar_presenca', { grupo: gcem, dia_encontro: dia, vieram, faltaram }));
}

/** tipo: 'oi' ou 'convite'; feito false desfaz */
export async function marcarContato(gcem, pessoa, tipo, feito) {
    await gravar(db().rpc('marcar_contato', { grupo: gcem, quem: pessoa, tipo_contato: tipo, feito }));
}

// ---------- Mural de avisos ----------

/** Os avisos no ar, sem as fotos, que pesam; quem publica recebe também os que já saíram */
export async function carregarAvisos() {
    return ler(() => db().from('avisos')
        .select('id, titulo, texto, modelo, fundo, data, hora, link, ate, destaque, autor, criado_em, atualizado_em')
        .order('ate', { ascending: false }).limit(200));
}

export async function carregarFotosAvisos(ids) {
    return ler(() => db().from('avisos').select('id, foto').in('id', ids));
}

/** Quem publica precisa da permissão "avisos"; o banco recusa os outros */
export async function publicarAviso(aviso) {
    await gravar(db().from('avisos').upsert(aviso, { onConflict: 'id' }));
}

export async function editarAviso(id, aviso) {
    await gravar(db().from('avisos').update(aviso).eq('id', id));
}

export async function apagarAviso(id) {
    await gravar(db().from('avisos').delete().eq('id', id));
}

// ---------- Diário devocional ----------

const CAMPOS_DIARIO = 'id, dia, modo, passagem, respostas, origem, criado_em';

/** Tudo o que a pessoa escreveu, do mais novo para o mais antigo. O banco só devolve ao dono */
export async function carregarDiario(userId) {
    return ler(() => db().from('diario').select(CAMPOS_DIARIO).eq('user_id', userId)
        .order('dia', { ascending: false }).order('criado_em', { ascending: false }).limit(1000));
}

/** Uma entrada, ou null. campo: 'id' ou 'origem' */
export async function carregarEntrada(userId, campo, valor) {
    return (await ler(() => db().from('diario').select(CAMPOS_DIARIO).eq('user_id', userId).eq(campo, valor)))[0] ?? null;
}

export async function salvarEntrada({ id, dia, modo, passagem, respostas, origem }) {
    await gravar(db().from('diario').upsert(
        { id, dia, modo, passagem, respostas, origem, atualizado_em: new Date().toISOString() }, { onConflict: 'id' }
    ));
}

export async function apagarEntrada(id) {
    await gravar(db().from('diario').delete().eq('id', id));
}

// ---------- O que a galera compartilha ----------

/** { devocionais, trechos: o que está no ar; minhas: o que a pessoa enviou, com a resposta da liderança } */
export async function carregarPublicacoes() {
    return ler(() => db().rpc('publicacoes_do_mag'));
}

/** Vai para a revisão da liderança. Repetir com o mesmo id corrige, sem duplicar */
export async function enviarPublicacao({ id, tipo, titulo = '', passagem = '', texto, pergunta = '', semNome = false, soGcem = false }) {
    await gravar(db().rpc('enviar_publicacao', {
        publicacao: id, novo_tipo: tipo, novo_titulo: titulo, nova_passagem: passagem, novo_texto: texto, nova_pergunta: pergunta,
        esconder_nome: semNome, so_gcem: soGcem,
    }));
}

export async function apagarPublicacao(id) {
    await gravar(db().rpc('apagar_publicacao', { publicacao: id }));
}

export async function dizerAmem(id, disse) {
    await gravar(db().rpc('dizer_amem', { quem_recebe: id, disse }));
}

/** Só para quem tem "devocionais": { pendentes, respondidas } */
export async function carregarRevisao() {
    return ler(() => db().rpc('publicacoes_para_revisar'));
}

/** versao: o atualizado_em lido; dia: quando entra no ar (null = hoje) */
export async function revisarPublicacao(id, versao, aprovar, { dia = null, recado = '' } = {}) {
    await gravar(db().rpc('revisar_publicacao', { publicacao: id, versao, aprovar, dia, novo_recado: recado }));
}

// ---------- Perfis de acesso (só o master) ----------

export async function carregarAcessos() {
    return ler(() => db().rpc('listar_acessos'));
}

export async function salvarAcesso(userId, { papel, permissoes, gcem }) {
    checar(
        await db().rpc('definir_acesso', { pessoa: userId, novo_papel: papel, novas_permissoes: permissoes, novo_gcem: gcem })
    );
}

// ---------- Feedback ----------

export async function enviarFeedback({ nome, tipo, texto }) {
    checar(await db().from('feedback').insert({ nome, tipo, texto }));
}

/** Só para quem tem "feedbacks" (o banco não devolve nada para os outros): os 200 mais novos */
export async function carregarFeedbacks() {
    return ler(() => db().from('feedback').select('nome, tipo, texto, criado_em').order('criado_em', { ascending: false }).limit(200));
}

// ---------- Galeria de fotos do site ----------

/** As fotos ficam no Google Drive do MAG; o servidor confere no banco se a pessoa é da liderança */
async function pedirGaleria(caminho, method = 'GET', body, signal) {
    const { data } = await client.auth.getSession();
    const r = await fetch(`${GALERIA}/${caminho}`, { method, body, signal, headers: { Authorization: `Bearer ${data?.session?.token}` } });
    const resposta = await r.json().catch(() => null);
    if (!r.ok) throw Object.assign(resposta?.erro ? new ErroClaro(resposta.erro) : new Error(`galeria ${r.status}`), { status: r.status });
    return resposta;
}

/** Todos os eventos com as fotos, do mais novo para o mais antigo (inclui os que ainda não têm foto) */
export const carregarGaleria = () => insistir(() => pedirGaleria('eventos'));

export const criarEvento = async (dados) => (await pedirGaleria('eventos', 'POST', JSON.stringify(dados))).id;

export const salvarEvento = (id, dados) => pedirGaleria(`eventos?id=${id}`, 'PATCH', JSON.stringify(dados));

export const apagarEvento = (id) => pedirGaleria(`eventos?id=${id}`, 'DELETE');

export const apagarFoto = (id) => pedirGaleria(`fotos?id=${id}`, 'DELETE');

export function enviarFoto(foto) {
    const body = new FormData();
    for (const [campo, valor] of Object.entries(foto)) body.append(campo, valor);
    // sem prazo, uma foto presa na conexão seguraria a fila
    return pedirGaleria('fotos', 'POST', body, AbortSignal.timeout(90_000));
}
