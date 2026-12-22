// Página da galeria: /galeria/ lista os eventos e /galeria/#/<evento> mostra as fotos dele.
import '@fontsource-variable/anybody/standard.css';
import '@fontsource-variable/dm-sans';
import '@fontsource/dm-mono/latin-500.css';
import '../styles/main.css';
import '../styles/galeria.css';
import { buscarAlbuns, cardAlbum, contarFotos, dataPorExtenso, el } from './comum.js';
import { fecharVisor, mosaico } from './visor.js';

const app = document.getElementById('app');
const TITULO = document.title;

function cabecalho(rotulo, titulo, texto) {
    return el('header', { class: 'col' },
        el('span', { class: 'tag' }, rotulo),
        el('h1', { class: 'titulo' }, titulo),
        el('p', { class: 'lead' }, texto));
}

const aviso = (titulo, texto) =>
    el('div', { class: 'card tracejado g-aviso' }, el('h2', { class: 'grande' }, titulo), el('p', {}, texto));

function telaEventos(albuns) {
    document.title = TITULO;
    app.replaceChildren(
        cabecalho('Galeria', 'A gente em fotos', 'Os melhores momentos do MAG, evento por evento.'),
        albuns.length
            ? el('div', { class: 'g-lista' }, ...albuns.map((a) => cardAlbum({ ...a, capa: a.fotos[0].mini, total: a.fotos.length })))
            : aviso('As fotos estão chegando', 'Assim que a liderança publicar o primeiro evento, ele aparece aqui.'));
}

function telaEvento(album) {
    document.title = `${album.titulo} • Galeria do MAG Zona Sul`;
    app.replaceChildren(
        el('a', { class: 'mais', href: '#/' }, '← Todos os eventos'),
        cabecalho(dataPorExtenso(album.data), album.titulo, contarFotos(album.fotos.length)),
        mosaico(album));
}

try {
    const albuns = await buscarAlbuns();
    const desenhar = () => {
        fecharVisor();
        const slug = location.hash.replace(/^#\/?/, '');
        const album = albuns.find((a) => a.slug === slug);
        if (album) telaEvento(album);
        else telaEventos(albuns);
    };
    // o navegador guarda a rolagem de cada tela; numa tela nova começa do alto
    let voltando = false;
    window.addEventListener('popstate', () => { voltando = history.state?.vista === true; });
    window.addEventListener('hashchange', () => {
        desenhar();
        if (!voltando) window.scrollTo({ top: 0, behavior: 'instant' });
        history.replaceState({ vista: true }, '');
    });
    history.replaceState({ vista: true }, '');
    desenhar();
} catch (erro) {
    console.error(erro);
    app.replaceChildren(
        cabecalho('Galeria', 'A gente em fotos', 'Os melhores momentos do MAG, evento por evento.'),
        aviso('Não deu para carregar as fotos', 'Confira sua internet e recarregue a página.'));
}
