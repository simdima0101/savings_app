"use client";

// React context wrapping the store. Loads from localStorage on mount,
// persists on every change, and exposes typed actions to the UI.

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "./types";
import {
  ActionResult,
  NewGoalInput,
  addDeposit,
  addWithdrawal,
  confirmPurchase,
  createGoal,
  initialState,
  load,
  postponePurchase,
  resetAll,
  resistPurchase,
  save,
  updateGoalNote,
} from "./store";

interface AppContextValue {
  state: AppState;
  ready: boolean;
  createGoal: (input: NewGoalInput) => void;
  setGoalNote: (goalId: string, note: string) => void;
  deposit: (goalId: string, amount: number, note?: string) => ActionResult;
  withdraw: (goalId: string, amount: number, note?: string) => void;
  resistPurchase: (
    goalId: string,
    amount: number,
    what?: string,
    fromPendingId?: string,
  ) => ActionResult;
  confirmPurchase: (
    amount: number,
    what?: string,
    fromPendingId?: string,
  ) => void;
  postponePurchase: (amount: number, what?: string) => void;
  reset: () => void;
}

const Ctx = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    setState(load());
    setReady(true);
  }, []);

  const commit = (next: AppState) => {
    stateRef.current = next;
    setState(next);
    save(next);
  };

  const value: AppContextValue = {
    state,
    ready,
    createGoal: (input) => commit(createGoal(stateRef.current, input)),
    setGoalNote: (goalId, note) =>
      commit(updateGoalNote(stateRef.current, goalId, note)),
    deposit: (goalId, amount, note) => {
      const res = addDeposit(stateRef.current, goalId, amount, note);
      commit(res.state);
      return res;
    },
    withdraw: (goalId, amount, note) =>
      commit(addWithdrawal(stateRef.current, goalId, amount, note)),
    resistPurchase: (goalId, amount, what, fromPendingId) => {
      const res = resistPurchase(
        stateRef.current,
        goalId,
        amount,
        what,
        fromPendingId,
      );
      commit(res.state);
      return res;
    },
    confirmPurchase: (amount, what, fromPendingId) =>
      commit(confirmPurchase(stateRef.current, amount, what, fromPendingId)),
    postponePurchase: (amount, what) =>
      commit(postponePurchase(stateRef.current, amount, what)),
    reset: () => commit(resetAll()),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
