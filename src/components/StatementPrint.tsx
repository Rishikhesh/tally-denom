import { formatDate, formatDateTime } from "@/lib/date";
import type { Statement } from "@/lib/statement";
import "./statement-print.css";

function inr(n: number): string {
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

interface Props {
  st: Statement;
  from: string;
  to: string;
  scopeLabel: string;
  generatedAt: number;
}

/** A4 statement layout. Hidden on screen; shown only when printing. */
export function StatementPrint({ st, from, to, scopeLabel, generatedAt }: Props) {
  const summary: [string, number, string?][] = [
    ["Opening balance", st.opening, formatDate(from)],
    ["Total credit", st.totalCredit, "Money in"],
    ["Total debit", st.totalDebit, "Money out"],
    ["Closing balance", st.closing, formatDate(to)],
  ];
  return (
    <div className="print-only stmt">
      <header className="stmt-head">
        <div className="stmt-brand">
          <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden>
            <rect width="64" height="64" rx="14" fill="#0a0a0a" />
            <rect x="16" y="24" width="32" height="6" rx="3" fill="#fff" />
            <rect x="16" y="34" width="32" height="6" rx="3" fill="#fff" />
          </svg>
          <div>
            <div className="stmt-name">Tally</div>
            <div className="stmt-eyebrow">Cash statement</div>
          </div>
        </div>
        <dl className="stmt-meta">
          <div><dt>Account</dt><dd>{scopeLabel}</dd></div>
          <div><dt>Period</dt><dd>{formatDate(from)} — {formatDate(to)}</dd></div>
          <div><dt>Generated</dt><dd>{formatDateTime(generatedAt)}</dd></div>
        </dl>
      </header>

      <section className="stmt-summary">
        {summary.map(([label, value, sub], i) => (
          <div key={label} className={i === 3 ? "is-closing" : undefined}>
            <span className="stmt-eyebrow">{`0${i + 1} / ${label}`}</span>
            <strong>₹ {inr(value)}</strong>
            <small>{sub}</small>
          </div>
        ))}
      </section>

      <table className="stmt-table">
        <colgroup>
          <col style={{ width: "13%" }} />
          <col />
          <col style={{ width: "15%" }} />
          <col style={{ width: "15%" }} />
          <col style={{ width: "16%" }} />
        </colgroup>
        <thead>
          <tr>
            <th>Date</th>
            <th>Particulars</th>
            <th className="num">Debit ₹</th>
            <th className="num">Credit ₹</th>
            <th className="num">Balance ₹</th>
          </tr>
        </thead>
        <tbody>
          <tr className="is-edge">
            <td className="date">{formatDate(from)}</td>
            <td>Opening balance</td>
            <td />
            <td />
            <td className="num">{inr(st.opening)}</td>
          </tr>
          {st.rows.map((r, i) => {
            const [head, ...rest] = r.particulars.split(" · ");
            return (
              <tr key={i}>
                <td className="date">{formatDate(r.txDate)}</td>
                <td>
                  <span className="tag">{r.type}</span>
                  <span className="part">{head}</span>
                  {rest.length > 0 && <span className="sub">{rest.join(" · ")}</span>}
                </td>
                <td className="num dr">{r.debit ? inr(r.debit) : "—"}</td>
                <td className="num">{r.credit ? inr(r.credit) : "—"}</td>
                <td className="num bal">{inr(r.balance)}</td>
              </tr>
            );
          })}
          {st.rows.length === 0 && (
            <tr>
              <td />
              <td className="empty" colSpan={4}>No transactions in this period.</td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr className="is-total">
            <td />
            <td>Total · {st.rows.length} transaction{st.rows.length === 1 ? "" : "s"}</td>
            <td className="num">{inr(st.totalDebit)}</td>
            <td className="num">{inr(st.totalCredit)}</td>
            <td />
          </tr>
          <tr className="is-closing">
            <td className="date">{formatDate(to)}</td>
            <td>Closing balance</td>
            <td />
            <td />
            <td className="num">{inr(st.closing)}</td>
          </tr>
        </tfoot>
      </table>

      <footer className="stmt-foot">
        <span>Opening + Credit − Debit = Closing</span>
        <span>
          ₹ {inr(st.opening)} + {inr(st.totalCredit)} − {inr(st.totalDebit)} = <b>₹ {inr(st.closing)}</b>
        </span>
      </footer>
      <p className="stmt-note">
        Computer-generated statement. Exchanges swap notes for equal value and are not listed.
      </p>
    </div>
  );
}
