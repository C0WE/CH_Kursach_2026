import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRubles } from '../src/money.js';
test('Суммы преобразуются в копейки без округления float', () => { assert.equal(parseRubles('0.29'),29); assert.equal(parseRubles('1000,01'),100001); assert.equal(parseRubles('1'),100); });
test('Отрицательные, дробные копейки и экспоненты запрещены', () => { for (const value of ['-1','0.001','1e3','abc','','Infinity','9007199254740991']) assert.equal(parseRubles(value),null); });
