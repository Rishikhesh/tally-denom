// Bank-style statement: opening balance, dated credit/debit rows with a
// running balance, closing balance. Pure — fed by the Firestore hooks.
//
// Credit (money in):  vouchers, funds, ledger "in"
// Debit  (money out): spends, ledger "out"
// Exchanges swap notes for the same sum, so they never appear.

export type StatementScope =
  | { kind: "all" }
  | { kind: "route"; id: string }
  | { kind: "ledger"; id: string };

export interface StatementInput {
  vouchers: { id: string; routeId: string; code: string; actualCode: string | null; total: number; txDate: string; createdAt: number }[];
  spends: { voucherId: string; routeId: string; note: string; amount: number; txDate: string; createdAt: number }[];
  funds: { title: string; amount: number; txDate: string; createdAt: number }[];
  ledgerEntries: { ledgerId: string; kind: "in" | "out"; title: string; amount: number; txDate: string; createdAt: number }[];
  routeNames: Map<string, string>;
  ledgerNames: Map<string, string>;
}

export interface StatementRow {
  txDate: string;
  createdAt: number;
  type: "Voucher" | "Spend" | "Fund" | "Ledger";
  particulars: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface Statement {
  opening: number;
  rows: StatementRow[];
  totalDebit: number;
  totalCredit: number;
  closing: number;
}

type Txn = Omit<StatementRow, "balance">;

function collect(input: StatementInput, scope: StatementScope): Txn[] {
  const out: Txn[] = [];
  const routeName = (id: string) => input.routeNames.get(id) ?? "Route";
  const voucherCode = new Map(input.vouchers.map((v) => [v.id, v.actualCode ?? v.code]));
  const inRoute = (routeId: string) => scope.kind === "all" || (scope.kind === "route" && scope.id === routeId);

  for (const v of input.vouchers) {
    if (!inRoute(v.routeId)) continue;
    out.push({
      txDate: v.txDate, createdAt: v.createdAt, type: "Voucher",
      particulars: `${routeName(v.routeId)} · VCH #${v.actualCode ?? v.code}`,
      credit: v.total, debit: 0,
    });
  }
  for (const s of input.spends) {
    if (!inRoute(s.routeId)) continue;
    const code = voucherCode.get(s.voucherId);
    out.push({
      txDate: s.txDate, createdAt: s.createdAt, type: "Spend",
      particulars: [s.note || "Spend", code && `VCH #${code}`, routeName(s.routeId)].filter(Boolean).join(" · "),
      credit: 0, debit: s.amount,
    });
  }
  if (scope.kind === "all") {
    for (const f of input.funds) {
      out.push({ txDate: f.txDate, createdAt: f.createdAt, type: "Fund", particulars: f.title, credit: f.amount, debit: 0 });
    }
  }
  for (const e of input.ledgerEntries) {
    if (scope.kind === "route") continue;
    if (scope.kind === "ledger" && scope.id !== e.ledgerId) continue;
    out.push({
      txDate: e.txDate, createdAt: e.createdAt, type: "Ledger",
      particulars: `${input.ledgerNames.get(e.ledgerId) ?? "Ledger"} · ${e.title}`,
      credit: e.kind === "in" ? e.amount : 0,
      debit: e.kind === "out" ? e.amount : 0,
    });
  }
  return out;
}

/** `from` / `to` are inclusive `YYYY-MM-DD`; omit either for an open end. */
export function buildStatement(
  input: StatementInput,
  scope: StatementScope,
  from?: string,
  to?: string,
): Statement {
  const txns = collect(input, scope).sort(
    (a, b) => a.txDate.localeCompare(b.txDate) || a.createdAt - b.createdAt,
  );
  let opening = 0;
  let balance = 0;
  let totalDebit = 0;
  let totalCredit = 0;
  const rows: StatementRow[] = [];
  for (const t of txns) {
    if (from && t.txDate < from) {
      opening += t.credit - t.debit;
      balance = opening;
      continue;
    }
    if (to && t.txDate > to) break;
    balance += t.credit - t.debit;
    totalCredit += t.credit;
    totalDebit += t.debit;
    rows.push({ ...t, balance });
  }
  return { opening, rows, totalDebit, totalCredit, closing: opening + totalCredit - totalDebit };
}
