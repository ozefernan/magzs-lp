import test from 'node:test';
import assert from 'node:assert/strict';
import { passosDaLideranca, passosDoDevocional, passosDoHub } from '../src/estudos/apresentacao.js';

const ids = (passos) => passos.map((p) => p.id);
const com = (papel, permissoes = [], gcem = null) => ({ papel, permissoes, gcem });

test('tutorial do Hub: no máximo dois passos', () => {
    assert.deepEqual(ids(passosDoHub()), ['inicio', 'devocionais']);
});

test('tutorial da liderança: um passo para cada tela liberada ao perfil', () => {
    assert.deepEqual(ids(passosDaLideranca(com('master'))), ['lideranca', 'gcem', 'integrantes', 'feedbacks', 'fotos', 'avisos', 'acessos']);
    assert.deepEqual(ids(passosDaLideranca(com('admin'))), ['lideranca', 'gcem', 'integrantes', 'feedbacks', 'fotos', 'avisos']);
    assert.deepEqual(ids(passosDaLideranca(com('integrante', ['fotos']))), ['lideranca', 'fotos']);
});

test('tutorial da liderança: o líder lê o que está liberado e de qual GCEM', () => {
    const passos = passosDaLideranca(com('lider', ['integrantes', 'fotos'], 'Teens'));
    const [inicio, painel] = passos;
    assert.deepEqual(ids(passos), ['lideranca', 'gcem', 'fotos']);
    assert.equal(inicio.titulo, 'Você é Líder');
    assert.match(inicio.texto, /Integrantes do GCEM Teens e Fotos\.$/);
    assert.match(painel.itens.join(' '), /Toque em um nome/);
});

test('tutorial da liderança: só o master lê sobre vincular contas', () => {
    const texto = (papel) => passosDaLideranca(com(papel))[2].itens.join(' ');
    assert.match(texto('master'), /Vincule/);
    assert.doesNotMatch(texto('admin'), /Vincule/);
});

test('tutorial da liderança: quem não é master não lê "Master"', () => {
    for (const acesso of [com('admin'), com('lider', ['integrantes'], 'Teens'), com('integrante', ['fotos'])]) {
        assert.doesNotMatch(JSON.stringify(passosDaLideranca(acesso)), /master/i);
    }
});

test('tutorial do Devocional: só o diário, começando por quem lê', () => {
    const passos = passosDoDevocional();
    assert.deepEqual(ids(passos), ['diario', 'perguntas']);
    assert.match(passos[0].texto, /nem a liderança/);
});
