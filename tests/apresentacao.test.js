import test from 'node:test';
import assert from 'node:assert/strict';
import { passosDaLideranca, passosDoDevocional, passosDoHub } from '../src/estudos/apresentacao.js';
import { SEM_ACESSO } from '../src/estudos/acesso.js';

const ids = (passos) => passos.map((p) => p.id);
const com = (papel, permissoes = [], gcem = null) => ({ papel, permissoes, gcem });

test('tutorial do Hub: a parte da liderança só aparece para quem tem alguma tela dela', () => {
    assert.deepEqual(ids(passosDoHub(SEM_ACESSO)), ['inicio', 'mural', 'estudos', 'devocionais']);
    assert.equal(ids(passosDoHub(com('master'))).at(-1), 'lideranca');
});

test('tutorial da liderança: um passo para cada tela liberada ao perfil', () => {
    assert.deepEqual(ids(passosDaLideranca(com('master'))), ['lideranca', 'gcem', 'integrantes', 'feedbacks', 'fotos', 'avisos', 'revisar', 'acessos']);
    assert.deepEqual(ids(passosDaLideranca(com('admin'))), ['lideranca', 'gcem', 'integrantes', 'feedbacks', 'fotos', 'avisos', 'revisar']);
    assert.deepEqual(ids(passosDaLideranca(com('integrante', ['fotos']))), ['lideranca', 'fotos']);
});

test('tutorial da liderança: o líder lê o que está liberado e de qual GCEM', () => {
    const [inicio, , integrantes] = passosDaLideranca(com('lider', ['integrantes', 'fotos'], 'Teens'));
    assert.equal(inicio.titulo, 'Você é Líder');
    assert.match(inicio.texto, /Integrantes do GCEM Teens e Fotos\.$/);
    assert.match(integrantes.itens[0], /GCEM Teens/);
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

test('tutorial do Devocional: começa dizendo que o diário é só da pessoa e avisa da revisão', () => {
    const passos = passosDoDevocional();
    assert.deepEqual(ids(passos), ['diario', 'perguntas', 'trecho', 'autor']);
    assert.match(passos[0].texto, /nem a liderança/);
    for (const passo of passos.slice(2)) assert.match(passo.itens.join(' '), /liderança lê/);
});
