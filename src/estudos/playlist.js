// Playlist do MAG no Spotify, com o player oficial. O que mudar lá aparece aqui sozinho.
// No celular e no Safari o player do Spotify só toca prévias; por isso o link fica sempre à vista.
import { idade } from './perfil.js';

const ID = '5BFhLVYrMmQn469RXxUED2';
// os termos do player proíbem o uso por quem sabemos ter menos de 13 anos
const IDADE_MINIMA = 13;

export function playlistMag(perfil) {
    const anos = idade(perfil?.nascimento);
    const comPlayer = anos === null || anos >= IDADE_MINIMA;
    return `
        <section class="card pl" aria-labelledby="tituloPlaylist">
            <div class="dv-cabeca">
                <h2 class="rot" id="tituloPlaylist">Playlist do MAG</h2>
                <a class="mais" href="https://open.spotify.com/playlist/${ID}" target="_blank" rel="noopener noreferrer">Abrir no Spotify →</a>
            </div>
            <p>${comPlayer ? 'Ouça um trecho aqui ou a música inteira no Spotify.' : 'Louvor para o seu devocional.'}</p>
            ${comPlayer ? `<iframe class="pl-player" src="https://open.spotify.com/embed/playlist/${ID}" title="Player do Spotify: playlist do MAG" height="80" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>` : ''}
        </section>`;
}
