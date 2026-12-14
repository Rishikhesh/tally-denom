import { ChevronLeft, FileDown, FileText } from "lucide-react";
import { useMemo, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import {
  useAllFunds,
  useAllLedgerEntries,
  useAllSpends,
  useAllVouchers,
  useLedgers,
  useRoutes,
} from "@/hooks/useData";
import { StatementPrint } from "@/components/StatementPrint";
import { useNavStore } from "@/hooks/useNavStore";
import { formatDate, todayInputDate } from "@/lib/date";
import { buildStatement, type Statement, type StatementScope } from "@/lib/statement";

function inr(n: number): string {
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function parseScope(v: string): StatementScope {
  const [kind, id] = v.split(":");
  if (kind === "route" || kind === "ledger") return { kind, id };
  return { kind: "all" };
}

function csvCell(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(st: Statement, from: string, to: string, scopeLabel: string) {
  const lines: (string | number)[][] = [
    ["Statement", scopeLabel],
    ["Period", `${formatDate(from)} to ${formatDate(to)}`],
    [],
    ["Date", "Type", "Particulars", "Debit", "Credit", "Balance"],
    [formatDate(from), "", "Opening balance", "", "", st.opening.toFixed(2)],
    ...st.rows.map((r) => [
      formatDate(r.txDate),
      r.type,
      r.particulars,
      r.debit ? r.debit.toFixed(2) : "",
      r.credit ? r.credit.toFixed(2) : "",
      r.balance.toFixed(2),
    ]),
    ["", "", "Total", st.totalDebit.toFixed(2), st.totalCredit.toFixed(2), ""],
    [formatDate(to), "", "Closing balance", "", "", st.closing.toFixed(2)],
  ];
  const csv = lines.map((l) => l.map(csvCell).join(",")).join("\r\n");
  // BOM so Excel reads UTF-8 (₹, Tamil names) correctly.
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `statement_${formatDate(from)}_to_${formatDate(to)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function printPdf(from: string, to: string) {
  // Chrome uses the document title as the PDF filename.
  const prev = document.title;
  document.title = `Statement ${formatDate(from)} to ${formatDate(to)}`;
  window.print();
  document.title = prev;
}

const fieldCls =
  "h-10 w-full min-w-0 border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-2 text-sm text-[var(--color-text)] outline-none";

export default function StatementScreen() {
  const vouchers = useAllVouchers();
  const spends = useAllSpends();
  const funds = useAllFunds();
  const ledgerEntries = useAllLedgerEntries();
  const routes = useRoutes();
  const ledgers = useLedgers();

  const today = todayInputDate();
  const [from, setFrom] = useState(`${today.slice(0, 8)}01`);
  const [to, setTo] = useState(today);
  const [scopeKey, setScopeKey] = useState("all");
  const [generatedAt, setGeneratedAt] = useState(() => Date.now());

  const routeNames = useMemo(() => new Map(routes.map((r) => [r.id, r.name])), [routes]);
  const ledgerNames = useMemo(() => new Map(ledgers.map((l) => [l.id, l.name])), [ledgers]);
  const scope = parseScope(scopeKey);
  const scopeLabel =
    scope.kind === "route"
      ? `Route: ${routeNames.get(scope.id) ?? "—"}`
      : scope.kind === "ledger"
        ? `Ledger: ${ledgerNames.get(scope.id) ?? "—"}`
        : "All accounts";

  const rangeOk = Boolean(from && to && from <= to);
  const st = useMemo(
    () =>
      buildStatement(
        { vouchers, spends, funds, ledgerEntries, routeNames, ledgerNames },
        parseScope(scopeKey),
        from,
        to,
      ),
    [vouchers, spends, funds, ledgerEntries, routeNames, ledgerNames, scopeKey, from, to],
  );

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 py-3">
        <button
          type="button"
          onClick={() => useNavStore.getState().goBack()}
          aria-label="Back"
          className="flex h-9 w-9 items-center justify-center border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-text)] active:bg-[var(--color-surface)]"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="flex flex-col">
          <div className="eyebrow">02 / STATEMENT</div>
          <h1 className="font-display text-lg">Statement</h1>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        {/* Filters */}
        <div className="grid grid-cols-2 gap-2 border-b border-[var(--color-border)] px-5 py-3">
          <label className="flex flex-col gap-1">
            <span className="eyebrow">FROM</span>
            <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={fieldCls} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="eyebrow">TO</span>
            <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={fieldCls} />
          </label>
          <label className="col-span-2 flex flex-col gap-1">
            <span className="eyebrow">ACCOUNT</span>
            <select value={scopeKey} onChange={(e) => setScopeKey(e.target.value)} className={fieldCls}>
              <option value="all">All (routes, spends, ledgers, funds)</option>
              {routes.length > 0 && (
                <optgroup label="Route">
                  {routes.map((r) => (
                    <option key={r.id} value={`route:${r.id}`}>{r.name}</option>
                  ))}
                </optgroup>
              )}
              {ledgers.length > 0 && (
                <optgroup label="Ledger">
                  {ledgers.map((l) => (
                    <option key={l.id} value={`ledger:${l.id}`}>{l.name}</option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>
        </div>

        {!rangeOk ? (
          <p className="px-5 py-8 text-center text-sm text-[var(--color-text-muted)]">
            Pick a From date on or before the To date.
          </p>
        ) : (
          <>
            {/* Summary */}
            <div className="grid grid-cols-2 border-b border-[var(--color-border)]">
              {[
                ["OPENING", st.opening],
                ["CLOSING", st.closing],
                ["TOTAL DEBIT", st.totalDebit],
                ["TOTAL CREDIT", st.totalCredit],
              ].map(([label, value], i) => (
                <div
                  key={label}
                  className={`flex flex-col gap-1 px-5 py-3 ${i % 2 ? "border-l border-[var(--color-border)]" : ""} ${i < 2 ? "border-b border-[var(--color-border)]" : ""}`}
                >
                  <span className="eyebrow">{label}</span>
                  <span className={`font-mono tabular-nums ${i === 1 ? "text-lg font-semibold" : "text-base"}`}>
                    ₹ {inr(value as number)}
                  </span>
                </div>
              ))}
            </div>

            {/* Export */}
            <div className="flex gap-2 border-b border-[var(--color-border)] px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  // Stamp the print time before the dialog snapshots the page.
                  flushSync(() => setGeneratedAt(Date.now()));
                  printPdf(from, to);
                }}
                className="flex h-10 flex-1 items-center justify-center gap-2 border border-[var(--color-border-strong)] bg-[var(--color-accent)] text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-accent-ink)] active:translate-y-px"
              >
                <FileText size={14} /> PDF
              </button>
              <button
                type="button"
                onClick={() => downloadCsv(st, from, to, scopeLabel)}
                className="flex h-10 flex-1 items-center justify-center gap-2 border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-text)] active:bg-[var(--color-surface)]"
              >
                <FileDown size={14} /> CSV
              </button>
            </div>

            {/* Ledger table */}
            <div className="px-5 py-3">
              <div className="grid grid-cols-[1fr_auto] gap-x-3 border-b-2 border-[var(--color-border-strong)] pb-1">
                <span className="eyebrow">PARTICULARS</span>
                <span className="eyebrow text-right">DR / CR · BAL</span>
              </div>
              <StatementLine date={from} label="Opening balance" balance={st.opening} strong />
              {st.rows.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">No transactions in this period.</p>
              ) : (
                st.rows.map((r, i) => (
                  <div key={i} className="grid grid-cols-[1fr_auto] gap-x-3 border-b border-[var(--color-border)] py-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{r.particulars}</div>
                      <div className="font-mono text-[11px] text-[var(--color-text-muted)]">
                        {formatDate(r.txDate)} · {r.type.toUpperCase()}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-sm">
                        {r.debit ? `${inr(r.debit)} Dr` : `${inr(r.credit)} Cr`}
                      </div>
                      <div className="text-[11px] text-[var(--color-text-muted)]">{inr(r.balance)}</div>
                    </div>
                  </div>
                ))
              )}
              <StatementLine date={to} label="Closing balance" balance={st.closing} strong />
            </div>
          </>
        )}
      </div>

      {rangeOk &&
        createPortal(
          <StatementPrint st={st} from={from} to={to} scopeLabel={scopeLabel} generatedAt={generatedAt} />,
          document.body,
        )}
    </div>
  );
}

function StatementLine({ date, label, balance, strong }: { date: string; label: string; balance: number; strong?: boolean }) {
  return (
    <div className="grid grid-cols-[1fr_auto] gap-x-3 border-b border-[var(--color-border-strong)] py-2">
      <div>
        <div className={`text-sm ${strong ? "font-semibold" : ""}`}>{label}</div>
        <div className="font-mono text-[11px] text-[var(--color-text-muted)]">{formatDate(date)}</div>
      </div>
      <div className="self-center text-right font-mono text-sm font-semibold tabular-nums">₹ {inr(balance)}</div>
    </div>
  );
}
