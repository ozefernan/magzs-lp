import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pode, resumoAcesso, SEM_ACESSO } from '../src/estudos/acesso.js';

test('só o master gerencia os acessos; o admin tem o resto', () => {
    const tudo = ['integrantes', 'feedbacks', 'fotos', 'avisos', 'devocionais'];
    for (const papel of ['master', 'admin']) assert.ok(tudo.every((f) => pode({ papel, permissoes: [] }, f)));
    assert.ok(pode({ papel: 'master', permissoes: [] }, 'acessos'));
    assert.ok(!pode({ papel: 'admin', permissoes: [] }, 'acessos'));
});

test('líder e integrante só têm o que foi liberado', () => {
    for (const papel of ['lider', 'integrante']) {
        assert.ok(pode({ papel, permissoes: ['fotos'] }, 'fotos'));
        assert.ok(!pode({ papel, permissoes: ['fotos'] }, 'integrantes'));
        assert.ok(!pode({ papel, permissoes: ['acessos'] }, 'acessos'));
    }
    assert.ok(!pode(SEM_ACESSO, 'feedbacks'));
});

test('resumo mostra o perfil, as funcionalidades e o GCEM', () => {
    assert.equal(resumoAcesso({ papel: 'lider', permissoes: ['fotos', 'integrantes'], gcem: 'Teens' }), 'Líder · Integrantes (Teens), Fotos');
    assert.equal(resumoAcesso(SEM_ACESSO), 'Integrante');
    assert.equal(resumoAcesso({ papel: 'admin', permissoes: [], gcem: null }), 'Admin');
});
