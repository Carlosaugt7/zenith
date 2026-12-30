import test from 'node:test';
import assert from 'node:assert/strict';
import { monthRange, localToday, shiftMonth, chartBuckets, summarize, cents, formatDay } from '../src/lib/financial-period.ts';
const tx = (id, date, amount, type = 'income', category = '') => ({id, date, amount, type, category});
test('dezembro/janeiro e ano bissexto', () => {
  assert.deepEqual(monthRange('2026-12'), {start:'2026-12-01', end:'2027-01-01'});
  assert.equal(shiftMonth('2027-01', -1), '2026-12');
  assert.equal(formatDay('2024-02-29'), '29/02/2024');
  assert.throws(() => formatDay('2026-02-29'));
});
test('Manaus não vira o dia às 00:00 UTC', () => {
  assert.equal(localToday(new Date('2026-12-01T02:00:00Z')), '2026-11-30');
  assert.equal(localToday(new Date('2026-12-01T04:00:00Z')), '2026-12-01');
});
test('limites mensais, transferências e centavos', () => {
  const rows = [tx('a','2026-11-30',100), tx('b','2026-12-01','10.10'), tx('c','2026-12-31','0.20'), tx('d','2027-01-01',999), tx('e','2026-12-20','3.30','expense'),tx('f','2026-12-20','90.00','expense','Transferência'),tx('g','2026-12-01',500,'income','Saldo Inicial')];
  assert.deepEqual(summarize(rows,monthRange('2026-12')), {income:10.3,expense:3.3,balance:7,savingsRate:68});
  assert.deepEqual(summarize([],monthRange('2026-12')), {income:0,expense:0,balance:0,savingsRate:0});
});
test('seis/doze meses completos, ordem e chaves distintas', () => {
  const six = chartBuckets('2026-12','6M');
  assert.equal(six.length,6); assert.equal(six[0].start,'2026-07-01'); assert.equal(six[5].end,'2027-01-01');
  const year = chartBuckets('2027-01','1A');
  assert.equal(year.length,12); assert.equal(new Set(year.map(x=>x.key)).size,12);
  assert.equal(year[0].key,'2026-02'); assert.equal(year.at(-1).key,'2027-01');
});
test('7 dias de verdade, cruzando o mês', () => {
  const week = chartBuckets('2026-12','7D','2026-12-03');
  assert.equal(week.length,7); assert.equal(week[0].start,'2026-11-27'); assert.equal(week.at(-1).end,'2026-12-04');
});
test('valores inválidos não se tornam zero silenciosamente', () => {
  assert.equal(cents('0.01'),1); assert.equal(cents(1.23),123);
  assert.throws(()=>cents('1.001')); assert.throws(()=>cents('-1')); assert.throws(()=>cents('abc'));
});
