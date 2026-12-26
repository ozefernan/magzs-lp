// Playlist do MAG no Spotify, com o player oficial. O que mudar lá aparece aqui sozinho.
// No celular e no Safari o player do Spotify só toca prévias; por isso o botão vem em destaque.
import { idade } from './perfil.js';

const ID = '5BFhLVYrMmQn469RXxUED2';
// os termos do player proíbem o uso por quem sabemos ter menos de 13 anos
const IDADE_MINIMA = 13;

export function playlistMag(perfil) {
    const anos = idade(perfil?.nascimento);
    const comPlayer = anos === null || anos >= IDADE_MINIMA;
    return `
        <section class="card pl ${comPlayer ? '' : 'so'}" aria-labelledby="tituloPlaylist">
            <div class="pl-txt">
                <span class="rot">Playlist do MAG</span>
                <h2 class="grande" id="tituloPlaylist">Louvor para o seu devocional</h2>
                <p>As músicas do MAG para ouvir enquanto lê e ora.</p>
                <div class="acoes"><a class="btn" href="https://open.spotify.com/playlist/${ID}" target="_blank" rel="noopener noreferrer">Abrir no Spotify</a></div>
                ${comPlayer ? '<p class="pl-nota">Aqui podem tocar só trechos. Para ouvir as músicas inteiras, abra no Spotify.</p>' : ''}
            </div>
            ${comPlayer ? `<iframe class="pl-player" src="https://open.spotify.com/embed/playlist/${ID}" title="Player do Spotify: playlist do MAG" height="352" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>` : ''}
        </section>`;
}
