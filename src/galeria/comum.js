// O que a página da galeria e a página inicial usam em comum.

// O servidor da galeria mora no projeto do acampa (repo acamp-hub), que tem as chaves do Google Drive.
// O vercel.json repassa /acampa2k26 para lá.
export const GALERIA = '/acampa2k26/api/galeria';

export async function buscarAlbuns(resumo = false) {
    const r = await fetch(`${GALERIA}${resumo ? '?resumo' : ''}`);
    if (!r.ok) throw new Error(`galeria ${r.status}`);
    return (await r.json()).albuns;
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

/** Fotos para a palavra da página inicial: uma de cada evento por vez, do mais novo para o mais antigo */
export function fotosDaPalavra(albuns) {
    const previas = albuns.map((a) => a.previas ?? [a.capa]);
    const maior = Math.max(...previas.map((p) => p.length));
    return Array.from({ length: maior }, (_, i) => previas.map((p) => p[i])).flat().filter(Boolean);
}

/** Fita com todas as fotos lado a lado, para correr dentro da palavra. `altura` em pixels da tela. */
export async function fitaDeFotos(albuns, altura) {
    const fotos = await Promise.all(fotosDaPalavra(albuns).map(async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        return img;
    }));
    const escala = Math.min(devicePixelRatio, 1.5);
    const h = Math.round(altura * escala);
    const w = Math.round(h * 1.5); // cada foto vira um quadro 3 por 2
    const tela = document.createElement('canvas');
    tela.width = w * fotos.length;
    tela.height = h;
    const c = tela.getContext('2d');
    fotos.forEach((f, i) => {
        const z = Math.max(w / f.naturalWidth, h / f.naturalHeight);
        const [lw, lh] = [w / z, h / z];
        c.drawImage(f, (f.naturalWidth - lw) / 2, (f.naturalHeight - lh) / 2, lw, lh, i * w, 0, w, h);
    });
    const blob = await new Promise((ok) => tela.toBlob(ok, 'image/jpeg', 0.85));
    return { url: URL.createObjectURL(blob), largura: tela.width / escala };
}
