import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/* Estas funções da base apagam ou movem dados a partir de um NIF, sem provar
   que ele é de quem pede. O portal do cliente não as pode chamar. */
const PROIBIDAS = /apagar_conta_do_nif|(preparar|concluir)_migracao_do_agregado/;
const raiz = path.join(import.meta.dirname, '..');

test('o portal não apaga nem migra contas a partir de um NIF', () => {
  let lidos = 0;
  for (const pasta of ['app', 'components', 'lib']) {
    for (const f of readdirSync(path.join(raiz, pasta), { recursive: true })) {
      if (!/\.tsx?$/.test(f) || / \d+\.tsx?$/.test(f)) continue;
      lidos++;
      assert.doesNotMatch(readFileSync(path.join(raiz, pasta, f), 'utf8'), PROIBIDAS, `${pasta}/${f}`);
    }
  }
  assert.ok(lidos > 50);
});
