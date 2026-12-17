import {
  Check,
  LogOut,
  Moon,
  Pencil,
  Plus,
  ShieldCheck,
  ShieldOff,
  Sun,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { isAdminPassword, useAdminStore } from "@/hooks/useAdminStore";
import { useAuth } from "@/hooks/useAuth";
import { clearAllData, createRoute } from "@/hooks/useData";
import { useNavStore } from "@/hooks/useNavStore";
import { useOperatorStore } from "@/hooks/useOperatorStore";
import { useTheme } from "@/hooks/useTheme";
import { signOut } from "@/lib/auth";

const NAME_MAX = 40;
const ROUTE_MAX = 60;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SettingsDialog({ open, onOpenChange }: Props) {
  const { theme, toggleTheme } = useTheme();
  const isAdmin = useAdminStore((s) => s.isAdmin);
  const enableAdmin = useAdminStore((s) => s.enable);
  const disableAdmin = useAdminStore((s) => s.disable);
  const operatorName = useOperatorStore((s) => s.name);
  const setOperatorName = useOperatorStore((s) => s.setName);

  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [pwError, setPwError] = useState<string | null>(null);

  const [nameEditing, setNameEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);

  const { user } = useAuth();
  const [routeDraft, setRouteDraft] = useState("");
  const [routeBusy, setRouteBusy] = useState(false);
  const [routeMsg, setRouteMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function addRoute() {
    const name = routeDraft.trim();
    if (!user || !name) return;
    if (name.length > ROUTE_MAX) {
      setRouteMsg({ ok: false, text: `Name must be ${ROUTE_MAX} characters or fewer` });
      return;
    }
    setRouteBusy(true);
    setRouteMsg(null);
    try {
      await createRoute(user.uid, { name });
      setRouteDraft("");
      setRouteMsg({ ok: true, text: `Added "${name}"` });
    } catch (e) {
      setRouteMsg({ ok: false, text: e instanceof Error ? e.message : "Failed to create route" });
    } finally {
      setRouteBusy(false);
    }
  }

  const [wipeOpen, setWipeOpen] = useState(false);
  const [wipePw, setWipePw] = useState("");
  const [wipeBusy, setWipeBusy] = useState(false);
  const [wipeMsg, setWipeMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function resetWipe() {
    setWipeOpen(false);
    setWipePw("");
    setWipeMsg(null);
  }
  async function submitWipe() {
    if (!user) return;
    if (!isAdminPassword(wipePw)) {
      setWipeMsg({ ok: false, text: "Wrong password" });
      return;
    }
    setWipeBusy(true);
    setWipeMsg(null);
    try {
      const n = await clearAllData(user.uid);
      setWipeOpen(false);
      setWipePw("");
      setWipeMsg({ ok: true, text: `Deleted ${n} records` });
    } catch (e) {
      setWipeMsg({ ok: false, text: e instanceof Error ? e.message : "Failed to clear data" });
    } finally {
      setWipeBusy(false);
    }
  }

  function resetPw() {
    setPwOpen(false);
    setPw("");
    setPwError(null);
  }
  function resetName() {
    setNameEditing(false);
    setNameDraft("");
    setNameError(null);
  }
  function startNameEdit() {
    setNameDraft(operatorName ?? "");
    setNameError(null);
    setNameEditing(true);
  }
  function saveName() {
    const next = nameDraft.trim();
    if (!next) {
      setNameError("Name is required");
      return;
    }
    if (next.length > NAME_MAX) {
      setNameError(`Name must be ${NAME_MAX} characters or fewer`);
      return;
    }
    setOperatorName(next);
    resetName();
  }
  function handleOpenChange(next: boolean) {
    if (!next) {
      resetPw();
      resetName();
      setRouteDraft("");
      setRouteMsg(null);
      resetWipe();
    }
    onOpenChange(next);
  }
  function submitPw() {
    if (enableAdmin(pw)) {
      resetPw();
    } else {
      setPwError("Wrong password");
    }
  }
  function handleDisable() {
    disableAdmin();
    // Drop back to the user-facing Entry tab — admin tabs are now hidden.
    useNavStore.getState().setTab("entry");
    handleOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-text)]"
      >
        <DialogHeader>
          <DialogTitle className="font-display">Settings</DialogTitle>
          <DialogDescription className="text-[var(--color-text-muted)]">
            Signed in. Manage appearance and access below.
          </DialogDescription>
        </DialogHeader>

        {/* Operator name (device-local) */}
        <div className="flex flex-col gap-2 border-t border-[var(--color-border)] py-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow">YOUR NAME</div>
              <div className="text-sm">{operatorName ?? "Not set"}</div>
            </div>
            {!nameEditing && (
              <button
                type="button"
                onClick={startNameEdit}
                className="flex h-10 items-center gap-1.5 border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-text)] active:bg-[var(--color-surface)]"
              >
                <Pencil size={14} />
                Edit
              </button>
            )}
          </div>
          {nameEditing && (
            <div className="flex flex-col gap-2">
              <Input
                type="text"
                value={nameDraft}
                onChange={(e) => {
                  setNameDraft(e.target.value);
                  setNameError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveName();
                }}
                placeholder="Your name"
                className="h-11 border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-base text-[var(--color-text)] shadow-none focus-visible:ring-0"
              />
              {nameError && (
                <span className="font-mono text-xs text-[var(--color-destructive)]">
                  {nameError}
                </span>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={resetName}
                  className="h-10 flex-1 border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 text-sm font-semibold text-[var(--color-text)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveName}
                  className="flex h-10 flex-1 items-center justify-center gap-2 border border-[var(--color-border-strong)] bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-ink)]"
                >
                  <Check size={14} />
                  Save
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Theme */}
        <div className="flex items-center justify-between border-t border-[var(--color-border)] py-3">
          <div>
            <div className="eyebrow">THEME</div>
            <div className="text-sm">{theme === "dark" ? "Dark" : "Light"}</div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-10 w-10 items-center justify-center border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-text)] active:bg-[var(--color-surface)]"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>

        {/* Routes — admin only */}
        {isAdmin && (
          <div className="flex flex-col gap-2 border-t border-[var(--color-border)] py-3">
            <div className="eyebrow">ADD ROUTE</div>
            <div className="flex items-stretch">
              <Input
                type="text"
                maxLength={ROUTE_MAX}
                value={routeDraft}
                onChange={(e) => {
                  setRouteDraft(e.target.value);
                  setRouteMsg(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void addRoute();
                }}
                disabled={routeBusy}
                placeholder="Route name"
                aria-label="New route name"
                className="h-11 flex-1 border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-base text-[var(--color-text)] shadow-none focus-visible:ring-0"
              />
              <button
                type="button"
                onClick={() => void addRoute()}
                disabled={routeBusy || routeDraft.trim().length === 0}
                aria-label="Add route"
                className="flex h-11 w-11 items-center justify-center border border-l-0 border-[var(--color-border-strong)] bg-[var(--color-accent)] text-[var(--color-accent-ink)] disabled:opacity-40"
              >
                <Plus size={16} />
              </button>
            </div>
            {routeMsg && (
              <span
                className={
                  routeMsg.ok
                    ? "font-mono text-xs text-[var(--color-text-muted)]"
                    : "font-mono text-xs text-[var(--color-destructive)]"
                }
              >
                {routeMsg.text}
              </span>
            )}
          </div>
        )}

        {/* Clear all data — admin only, re-asks the password */}
        {isAdmin && (
          <div className="flex flex-col gap-2 border-t border-[var(--color-border)] py-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="eyebrow">CLEAR ALL DATA</div>
                <div className="text-sm text-[var(--color-text-muted)]">
                  Deletes every voucher, spend, ledger and record. Routes are kept.
                </div>
              </div>
              {!wipeOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setWipeOpen(true);
                    setWipeMsg(null);
                  }}
                  className="flex h-10 shrink-0 items-center gap-1.5 border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-text)] active:bg-[var(--color-surface)]"
                >
                  <Trash2 size={14} />
                  Clear
                </button>
              )}
            </div>
            {wipeOpen && (
              <div className="flex flex-col gap-2">
                <Input
                  type="password"
                  value={wipePw}
                  onChange={(e) => {
                    setWipePw(e.target.value);
                    setWipeMsg(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void submitWipe();
                  }}
                  disabled={wipeBusy}
                  placeholder="Admin password"
                  aria-label="Admin password to clear data"
                  className="h-11 border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-base text-[var(--color-text)] shadow-none focus-visible:ring-0"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={resetWipe}
                    disabled={wipeBusy}
                    className="h-10 flex-1 border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 text-sm font-semibold text-[var(--color-text)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void submitWipe()}
                    disabled={wipeBusy || wipePw.length === 0}
                    className="flex h-10 flex-1 items-center justify-center gap-2 border border-[var(--color-destructive)] bg-[var(--color-destructive)] px-4 text-sm font-semibold text-white disabled:opacity-40"
                  >
                    <Trash2 size={14} />
                    {wipeBusy ? "Deleting…" : "Delete everything"}
                  </button>
                </div>
              </div>
            )}
            {wipeMsg && (
              <span
                className={
                  wipeMsg.ok
                    ? "font-mono text-xs text-[var(--color-text-muted)]"
                    : "font-mono text-xs text-[var(--color-destructive)]"
                }
              >
                {wipeMsg.text}
              </span>
            )}
          </div>
        )}

        {/* Admin mode */}
        <div className="flex flex-col gap-2 border-t border-b border-[var(--color-border)] py-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow">ADMIN MODE</div>
              <div className="text-sm">{isAdmin ? "On" : "Off"}</div>
            </div>
            {isAdmin ? (
              <button
                type="button"
                onClick={handleDisable}
                className="flex h-10 items-center gap-1.5 border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-text)] active:bg-[var(--color-surface)]"
              >
                <ShieldOff size={14} />
                Disable
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPwOpen((v) => !v);
                  setPw("");
                  setPwError(null);
                }}
                className="flex h-10 items-center gap-1.5 border border-[var(--color-border-strong)] bg-[var(--color-accent)] px-3 text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-accent-ink)] active:opacity-80"
              >
                <ShieldCheck size={14} />
                Enable
              </button>
            )}
          </div>

          {!isAdmin && pwOpen && (
            <div className="flex flex-col gap-2">
              <Input
                type="password"
                value={pw}
                onChange={(e) => {
                  setPw(e.target.value);
                  setPwError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submitPw();
                }}
                placeholder="Admin password"
                className="h-11 border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-base text-[var(--color-text)] shadow-none focus-visible:ring-0"
              />
              {pwError && (
                <span className="font-mono text-xs text-[var(--color-destructive)]">
                  {pwError}
                </span>
              )}
              <button
                type="button"
                onClick={submitPw}
                className="h-10 border border-[var(--color-border-strong)] bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-ink)]"
              >
                Unlock admin
              </button>
            </div>
          )}
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            className="h-10 border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 text-sm font-semibold text-[var(--color-text)]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              handleOpenChange(false);
              void signOut();
            }}
            className="flex h-10 items-center gap-2 border border-[var(--color-border-strong)] bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-ink)]"
          >
            <LogOut size={14} />
            Sign out
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
