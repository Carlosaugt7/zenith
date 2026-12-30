// Data contábil DATE (YYYY-MM-DD), sem converter para o fuso do navegador.
export type FinanceScope = 'personal' | 'business' | 'all';
export type FinanceTransaction = {
  id: string; date: string; type: string; amount: string | number; category?: string | null;
};
export type DateRange = { start: string; end: string }; // fim exclusivo
export type Bucket = DateRange & { key: string; label: string };
const dateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Manaus', year: 'numeric', month: '2-digit', day: '2-digit',
});
export function localToday(now = new Date()): string {
  const parts = dateFormat.formatToParts(now);
  const part = (type: string) => parts.find(p => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
function utcDate(day: string) {
  const date = new Date(day + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== day) throw new Error('Data inválida: ' + day);
  return date;
}
export function shiftDays(day: string, delta: number): string {
  const date = utcDate(day);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}
export function shiftMonth(month: string, delta: number): string {
  const date = utcDate(month + '-01');
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 7);
}
export function monthRange(month: string): DateRange {
  return { start: shiftMonth(month, 0) + '-01', end: shiftMonth(month, 1) + '-01' };
}
export function formatDay(day: string): string {
  utcDate(day);
  return day.split('-').reverse().join('/');
}
export function cents(amount: number | string): number {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(amount));
  if (!match) throw new Error('Valor monetário inválido: ' + String(amount));
  const n = Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
  if (!Number.isSafeInteger(n)) throw new Error('Valor excede limite seguro');
  return n;
}
function add(a: number, b: number) {
  const n = a + b;
  if (!Number.isSafeInteger(n)) throw new Error('Total excede limite seguro');
  return n;
}
export function isInternalTransfer(t: FinanceTransaction) {
  return t.type === 'transfer' || t.category?.trim().toLowerCase() === 'transferência';
}
export function summarize(rows: FinanceTransaction[], range: DateRange) {
  let income = 0, expense = 0;
  for (const t of rows) {
    if (t.date < range.start || t.date >= range.end || isInternalTransfer(t) || t.category?.trim().toLowerCase() === 'saldo inicial') continue;
    if (t.type === 'income') income = add(income, cents(t.amount));
    else if (t.type === 'expense') expense = add(expense, cents(t.amount));
    else throw new Error('Tipo de transação desconhecido: ' + t.type);
  }
  return { income: income / 100, expense: expense / 100, balance: (income - expense) / 100,
    savingsRate: income ? Math.round((income - expense) / income * 100) : 0 };
}
export function chartBuckets(month: string, period: string, today = localToday()): Bucket[] {
  const monthLabel = (key: string) => new Intl.DateTimeFormat('pt-BR', {
    month: 'short', year: '2-digit', timeZone: 'UTC'
  }).format(utcDate(key + '-01'));
  if (period === '7D') {
    const end = month === today.slice(0, 7) ? shiftDays(today, 1) : monthRange(month).end;
    return Array.from({ length: 7 }, (_, i) => {
      const start = shiftDays(end, i - 7);
      return { key: start, start, end: shiftDays(start, 1), label: formatDay(start).slice(0, 5) };
    });
  }
  const count = { '1M': 1, '3M': 3, '6M': 6, '1A': 12 }[period];
  if (!count) throw new Error('Período inválido');
  return Array.from({ length: count }, (_, i) => {
    const key = shiftMonth(month, i - count + 1);
    return { key, ...monthRange(key), label: monthLabel(key) };
  });
}
