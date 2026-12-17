import { create } from "zustand";

// Admin mode unlocks the Home / Ledger / Records tabs and the voucher
// verify / unverify actions. The Entry tab is the only user-facing surface.
const ADMIN_PASSWORD = "admin-thiru-open";
const STORAGE_KEY = "tally.admin";

// Google accounts that are admin without typing the password. Each still has
// its own separate data (Firestore is scoped per account).
const ADMIN_EMAILS = ["sugarcanehutt@gmail.com"];

export function isAdminEmail(email: string | null | undefined): boolean {
  return !!email && ADMIN_EMAILS.includes(email.toLowerCase());
}

export function isAdminPassword(password: string): boolean {
  return password.trim() === ADMIN_PASSWORD;
}

function readInitial(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

interface AdminState {
  isAdmin: boolean;
  /** Returns true if the password matched and admin mode was enabled. */
  enable: (password: string) => boolean;
  /** Turn admin on without a password (used for ADMIN_EMAILS). */
  grant: () => void;
  disable: () => void;
}

export const useAdminStore = create<AdminState>((set) => ({
  isAdmin: readInitial(),
  enable: (password) => {
    if (!isAdminPassword(password)) return false;
    useAdminStore.getState().grant();
    return true;
  },
  grant: () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore persistence failure */
    }
    set({ isAdmin: true });
  },
  disable: () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore persistence failure */
    }
    set({ isAdmin: false });
  },
}));
