import { expect, test } from "bun:test";
import { buildStatement, type StatementInput } from "../src/lib/statement";

const input: StatementInput = {
  vouchers: [
    { id: "v1", routeId: "r1", code: "A", actualCode: null, total: 1000, txDate: "2026-12-01", createdAt: 1 },
    { id: "v2", routeId: "r2", code: "B", actualCode: "B9", total: 500, txDate: "2026-12-05", createdAt: 2 },
  ],
  spends: [{ voucherId: "v1", routeId: "r1", note: "Petrol", amount: 100, txDate: "2026-12-05", createdAt: 3 }],
  funds: [{ title: "Float", amount: 50, txDate: "2026-12-10", createdAt: 4 }],
  ledgerEntries: [
    { ledgerId: "l1", kind: "out", title: "Bank", amount: 300, txDate: "2026-12-06", createdAt: 5 },
    { ledgerId: "l1", kind: "in", title: "Return", amount: 20, txDate: "2026-12-20", createdAt: 6 },
  ],
  routeNames: new Map([["r1", "Koduvai"], ["r2", "Palladam"]]),
  ledgerNames: new Map([["l1", "Main"]]),
};

test("all scope: opening, running balance, closing", () => {
  const s = buildStatement(input, { kind: "all" }, "2026-12-05", "2026-12-10");
  expect(s.opening).toBe(1000);
  expect(s.rows.map((r) => r.balance)).toEqual([1500, 1400, 1100, 1150]);
  expect(s.totalCredit).toBe(550);
  expect(s.totalDebit).toBe(400);
  expect(s.closing).toBe(1150);
  expect(s.rows[0].particulars).toBe("Palladam · VCH #B9");
});

test("route scope excludes funds + ledger", () => {
  const s = buildStatement(input, { kind: "route", id: "r1" });
  expect(s.rows.map((r) => r.type)).toEqual(["Voucher", "Spend"]);
  expect(s.closing).toBe(900);
});

test("ledger scope only that ledger", () => {
  const s = buildStatement(input, { kind: "ledger", id: "l1" }, "2026-12-07");
  expect(s.opening).toBe(-300);
  expect(s.closing).toBe(-280);
});
