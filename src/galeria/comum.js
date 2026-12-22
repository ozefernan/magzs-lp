// O que a página da galeria e a página inicial usam em comum.

export async function buscarAlbuns(resumo = false) {
    const r = await fetch(`/api/galeria${resumo ? '?resumo' : ''}`);
    if (!r.ok) throw new Error(`galeria ${r.status}`);
    return (await r.json()).albuns;
}

/** Endereço do evento: "Acampa 2K26" vira "acampa-2k26" */
export const slugDe = (titulo) =>
    titulo.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Junta { slug } a cada evento; nomes repetidos ganham o começo do id */
export function comSlug(albuns) {
    const vezes = {};
    for (const a of albuns) vezes[slugDe(a.titulo)] = (vezes[slugDe(a.titulo)] ?? 0) + 1;
    return albuns.map((a) => {
        const base = slugDe(a.titulo);
        return { ...a, slug: base && vezes[base] === 1 ? base : `${base || 'evento'}-${a.id.slice(0, 4)}` };
    });
}

/** "2026-12-04" vira "4 de dezembro de 2026" */
export const dataPorExtenso = (iso) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const contarFotos = (n) => `${n} ${n === 1 ? 'foto' : 'fotos'}`;

export function el(tag, atributos = {}, ...filhos) {
    const novo = document.createElement(tag);
    for (const [nome, valor] of Object.entries(atributos)) novo.setAttribute(nome, valor);
    novo.append(...filhos);
    return novo;
}

/** Card de um evento: capa, nome, data e total de fotos */
export function cardAlbum({ titulo, data, slug, capa, total }) {
    return el('a', { class: 'g-card', href: `/galeria/#/${slug}` },
        el('img', { src: capa, alt: '', loading: 'lazy', decoding: 'async' }),
        el('span', { class: 'g-card-txt' },
            el('b', { class: 'grande' }, titulo),
            el('small', {}, `${dataPorExtenso(data)} · ${contarFotos(total)}`)));
}
