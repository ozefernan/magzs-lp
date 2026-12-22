import test from 'node:test';
import assert from 'node:assert/strict';
import { mascaraTelefone, mascaraData, mascaraInstagram, dataParaIso, isoParaData } from '../src/estudos/mascaras.js';

test('telefone: celular, fixo, +55 colado e incompleto', () => {
    assert.equal(mascaraTelefone('11912345678'), '(11) 91234-5678');
    assert.equal(mascaraTelefone('1131234567'), '(11) 3123-4567');
    assert.equal(mascaraTelefone('+55 11 91234-5678'), '(11) 91234-5678');
    assert.equal(mascaraTelefone('(11'), '(11');
    assert.equal(mascaraTelefone('('), '');
    assert.equal(mascaraTelefone(null), '');
});

test('data: formata e só converte dia que existe', () => {
    assert.equal(mascaraData('05032008'), '05/03/2008');
    assert.equal(mascaraData('0503'), '05/03');
    assert.equal(dataParaIso('05/03/2008'), '2008-03-05');
    assert.equal(dataParaIso('29/02/2008'), '2008-02-29');
    assert.equal(dataParaIso('31/02/2008'), null);
    assert.equal(dataParaIso('05/03/08'), null);
    assert.equal(isoParaData('2008-03-05'), '05/03/2008');
});

test('instagram: aceita link ou @', () => {
    assert.equal(mascaraInstagram('https://www.instagram.com/mag.zonasul/?hl=pt'), 'mag.zonasul');
    assert.equal(mascaraInstagram('@MagZonaSul'), 'magzonasul');
});
