import { BookOpen, Home, Plus, Scale } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { type TabId } from "@/hooks/useNavStore";
import { cn } from "@/lib/utils";

export type { TabId };

interface Props {
  active: TabId;
  onChange: (next: TabId) => void;
  /** When false, only the user-facing Entry tab is shown. */
  isAdmin?: boolean;
}

type IconCmp = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

const TABS: Array<{ id: TabId; label: string; Icon: IconCmp; admin: boolean }> =
  [
    { id: "home", label: "Home", Icon: Home, admin: true },
    { id: "entry", label: "Entry", Icon: Plus, admin: false },
    { id: "ledger", label: "Ledger", Icon: Scale, admin: true },
    { id: "records", label: "Records", Icon: BookOpen, admin: true },
  ];

export function TabBar({ active, onChange, isAdmin = false }: Props) {
  const tabs = isAdmin ? TABS : TABS.filter((t) => !t.admin);
  return (
    <nav
      aria-label="Primary navigation"
      className="tab-bar absolute inset-x-0 z-40 flex border-t border-[var(--color-border-strong)] bg-[var(--color-bg)]"
      style={{
        bottom: "var(--tab-safe-bottom)",
        height: "var(--tab-bar-height)",
      }}
    >
      {tabs.map(({ id, label, Icon }) => {
        const isActive = id === active;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-current={isActive ? "page" : undefined}
            aria-label={label}
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] transition-colors",
              isActive
                ? "bg-[var(--color-accent)] text-[var(--color-accent-ink)]"
                : "bg-[var(--color-bg)] text-[var(--color-text)]",
            )}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
