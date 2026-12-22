import { createClient } from '@neon/neon-js';
import { NEON_DATABASE_URL, SCHEMA } from './config.js';

export const client = createClient(NEON_DATABASE_URL);
const db = () => client.schema(SCHEMA);

// ---------- Autenticação ----------

export async function sessaoAtual() {
    try {
        const { data } = await client.auth.getSession();
        return data?.session ? data.user : null;
    } catch {
        return null;
    }
}

export async function entrar(email, senha) {
    const { data } = await client.auth.signIn.email({ email, password: senha });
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
    if (error) throw new Error(error.message || 'Erro ao falar com o servidor');
    return data;
}

/** Retorna { inscricoes: {slug: iniciado_em}, progresso: {slug: Set(itens)} } */
export async function carregarProgresso(userId) {
    // filtra pelo próprio usuário: admins também podem ler o progresso dos outros
    const [insc, prog] = await Promise.all([
        db().from('inscricoes').select('estudo, iniciado_em').eq('user_id', userId),
        db().from('progresso').select('estudo, item').eq('user_id', userId),
    ]);
    const inscricoes = {};
    for (const r of checar(insc)) inscricoes[r.estudo] = r.iniciado_em;
    const progresso = {};
    for (const r of checar(prog)) (progresso[r.estudo] ??= new Set()).add(r.item);
    return { inscricoes, progresso };
}

export async function iniciarEstudo(slug) {
    const res = await db().from('inscricoes').insert({ estudo: slug }).select('iniciado_em');
    return checar(res)?.[0]?.iniciado_em;
}

export async function marcarItem(slug, item, concluido) {
    if (concluido) {
        checar(await db().from('progresso').upsert({ estudo: slug, item: String(item) }, { ignoreDuplicates: true }));
    } else {
        checar(
            await db().from('progresso').delete().eq('estudo', slug).eq('item', String(item))
        );
    }
}

// ---------- Anotações (respostas e notas pessoais dos cadernos) ----------

/** Retorna { campo: texto } das anotações do usuário nesse estudo */
export async function carregarAnotacoes(userId, slug) {
    const linhas = checar(
        await db().from('anotacoes').select('campo, texto').eq('user_id', userId).eq('estudo', slug)
    );
    return Object.fromEntries(linhas.map((r) => [r.campo, r.texto]));
}

export async function salvarAnotacao(slug, campo, texto) {
    checar(
        await db()
            .from('anotacoes')
            .upsert(
                { estudo: slug, campo, texto, atualizado_em: new Date().toISOString() },
                { onConflict: 'user_id,estudo,campo' }
            )
    );
}

// ---------- Cadastro e liderança ----------

const CAMPOS_PERFIL = 'nome, email, whatsapp, nascimento, celula, tempo_cg, atividade, areas, instagram, autoriza_lideranca';

/** Retorna { perfil: cadastro da pessoa ou null, admin: true/false } */
export async function carregarPerfil(userId) {
    const [perfil, admin] = await Promise.all([
        db().from('perfis').select(CAMPOS_PERFIL).eq('user_id', userId),
        db().from('admins').select('user_id').eq('user_id', userId),
    ]);
    return { perfil: checar(perfil)[0] ?? null, admin: checar(admin).length > 0 };
}

export async function salvarPerfil(dados) {
    checar(
        await db()
            .from('perfis')
            .upsert({ ...dados, atualizado_em: new Date().toISOString() }, { onConflict: 'user_id' })
    );
}

/** Apaga só o cadastro; sem ele a liderança também deixa de ver o progresso */
export async function apagarPerfil(userId) {
    checar(await db().from('perfis').delete().eq('user_id', userId));
}

/** Só para admins: cadastros autorizados e o resumo do progresso de cada um */
export async function carregarIntegrantes() {
    const [perfis, resumo] = await Promise.all([
        // o filtro tira o cadastro do próprio admin quando ele não autorizou
        db().from('perfis').select(`user_id, ${CAMPOS_PERFIL}`).eq('autoriza_lideranca', true),
        db().from('resumo_progresso').select('user_id, estudo, feitos, ultimo_em'),
    ]);
    return { perfis: checar(perfis), resumo: checar(resumo) };
}

// ---------- Feedback ----------

export async function enviarFeedback({ nome, tipo, texto }) {
    checar(await db().from('feedback').insert({ nome, tipo, texto }));
}

/** Só para admins (o banco não devolve nada para os outros): os 200 mais novos */
export async function carregarFeedbacks() {
    return checar(
        await db().from('feedback').select('nome, tipo, texto, criado_em').order('criado_em', { ascending: false }).limit(200)
    );
}

// ---------- Galeria de fotos do site ----------

/** Todos os eventos, com as fotos, do mais novo para o mais antigo (inclui os que ainda não têm foto) */
export async function carregarGaleria() {
    const [albuns, fotos] = await Promise.all([
        db().from('albuns').select('id, titulo, data').order('data', { ascending: false }).order('criado_em', { ascending: false }),
        db().from('fotos').select('id, album_id, mini').order('ordem').order('id'),
    ]);
    const lista = checar(fotos);
    return checar(albuns).map((a) => ({ ...a, fotos: lista.filter((f) => f.album_id === a.id) }));
}

export async function criarAlbum({ titulo, data }) {
    return checar(await db().from('albuns').insert({ titulo, data }).select('id'))[0].id;
}

export async function salvarAlbum(id, { titulo, data }) {
    checar(await db().from('albuns').update({ titulo, data }).eq('id', id));
}

/** Os arquivos passam por /api/fotos, que confere no banco se a pessoa é da liderança */
async function pedirFotos(busca, opcoes) {
    const { data } = await client.auth.getSession();
    const r = await fetch(`/api/fotos${busca}`, { ...opcoes, headers: { Authorization: `Bearer ${data?.session?.token}` } });
    if (!r.ok) throw new Error((await r.json().catch(() => null))?.erro || 'Não deu certo agora. Tente de novo.');
}

export async function enviarFoto(foto) {
    const body = new FormData();
    for (const [campo, valor] of Object.entries(foto)) body.append(campo, valor);
    await pedirFotos('', { method: 'POST', body });
}

/** { foto: id } apaga uma foto; { album: id } apaga o evento com tudo */
export const apagarFotos = (alvo) => pedirFotos(`?${new URLSearchParams(alvo)}`, { method: 'DELETE' });
