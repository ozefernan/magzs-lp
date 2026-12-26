import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playlistMag } from '../src/estudos/playlist.js';

const nascidoHa = (anos) => ({ nascimento: `${new Date().getFullYear() - anos}-01-01` });

test('a playlist mostra o player e o botão, também para quem não tem cadastro', () => {
    for (const perfil of [null, { nascimento: null }, nascidoHa(13), nascidoHa(20)]) {
        const html = playlistMag(perfil);
        assert.match(html, /<iframe/);
        assert.match(html, /Abrir no Spotify/);
    }
});

test('menor de 13 anos vê só o botão, sem o player', () => {
    const html = playlistMag(nascidoHa(12));
    assert.doesNotMatch(html, /<iframe|trechos/);
    assert.match(html, /Abrir no Spotify/);
});
