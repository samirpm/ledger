"use client";

import React, { useState, useEffect, useRef } from "react";

interface ExpenseItem {
  description: string;
  amount: number;
}

export default function ClosingPage() {
  const today = new Date().toISOString().split("T")[0];
  const [date, setDate] = useState(today);
  return <ClosingForm key={date} date={date} today={today} onDateChange={setDate} />;
}

function ClosingForm({
  date,
  today,
  onDateChange,
}: {
  date: string;
  today: string;
  onDateChange: (d: string) => void;
}) {
  const [sales, setSales] = useState("");
  const [expenseItems, setExpenseItems] = useState<ExpenseItem[]>([{ description: "", amount: 0 }]);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"loading" | "idle" | "closing" | "closed" | "already_closed">("loading");
  const [existingClosure, setExistingClosure] = useState<any>(null);
  const [syncResult, setSyncResult] = useState<string>("");
  const salesRef = useRef<HTMLInputElement>(null);
  const lastItemRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setStatus("loading");
    fetch(`/api/data?date=${encodeURIComponent(date)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.entry) {
          setExistingClosure(data.entry);
          setSales(String(data.entry.sales));
          setExpenseItems(
            data.entry.expenseItems?.length
              ? data.entry.expenseItems
              : [{ description: "", amount: 0 }]
          );
          setNotes(data.entry.notes || "");
          setStatus("already_closed");
        } else {
          setSales("");
          setExpenseItems([{ description: "", amount: 0 }]);
          setNotes("");
          setExistingClosure(null);
          setStatus("idle");
          setTimeout(() => salesRef.current?.focus(), 0);
        }
      })
      .catch(() => setStatus("idle"));
  }, [date]);

  const salesNum = parseFloat(sales) || 0;
  const expensesNum = expenseItems.reduce((sum, item) => sum + (item.amount || 0), 0);
  const profit = salesNum - expensesNum;

  const updateItem = (index: number, field: keyof ExpenseItem, value: string | number) => {
    setExpenseItems((prev) => {
      const next = prev.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      );
      return next;
    });
  };

  const addItem = () => {
    setExpenseItems((prev) => [...prev, { description: "", amount: 0 }]);
    setTimeout(() => lastItemRef.current?.focus(), 0);
  };

  const removeItem = (index: number) => {
    setExpenseItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCloseDay = async () => {
    setStatus("closing");
    setSyncResult("");
    const filteredItems = expenseItems.filter((item) => item.description.trim() && item.amount > 0);
    const closedAt = new Date().toISOString();

    try {
      const res = await fetch("/api/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          sales: salesNum,
          expenses: expensesNum,
          profit,
          notes,
          expenseItems: filteredItems,
          closedAt,
        }),
      });

      if (res.ok) {
        setStatus("closed");
      } else {
        const data = await res.json();
        setSyncResult(data.error || "Failed to save.");
        setStatus("idle");
      }
    } catch {
      setSyncResult("Network error.");
      setStatus("idle");
    }
  };

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  if (status === "loading") {
    return (
      <div className="max-w-lg mx-auto flex items-center justify-center min-h-[40vh]">
        <p className="text-on-surface-variant text-sm">Loading...</p>
      </div>
    );
  }

  if (status === "already_closed") {
    return (
      <div className="max-w-lg mx-auto space-y-8 pb-32">
        <div className="glass-card rounded-3xl p-12 text-center space-y-4 border border-outline-variant/20">
          <span className="material-symbols-outlined text-outline text-6xl">lock</span>
          <h2 className="font-display text-2xl font-bold text-on-surface">Already Closed</h2>
          <p className="text-on-surface-variant text-sm">
            {date} has already been closed.
          </p>
          <div className="mt-6 space-y-2 text-left max-w-xs mx-auto">
            <div className="flex justify-between text-sm">
              <span className="text-on-surface-variant">Sales</span>
              <span className="font-semibold text-primary">{fmt(existingClosure?.sales || salesNum)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-on-surface-variant">Expenses</span>
              <span className="font-semibold text-error">{fmt(existingClosure?.expenses || expensesNum)}</span>
            </div>
            <div className="flex justify-between text-sm border-t border-outline-variant/20 pt-2">
              <span className="font-bold text-on-surface">Profit</span>
              <span className={`font-bold ${(existingClosure?.profit || profit) >= 0 ? "text-secondary" : "text-error"}`}>
                {fmt(existingClosure?.profit || profit)}
              </span>
            </div>
          </div>
          <div className="mt-6">
            <button
              onClick={() => onDateChange(today)}
              className="px-6 py-3 bg-primary text-white rounded-2xl font-bold text-sm hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-primary/20"
            >
              Go to Today
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === "closed") {
    return (
      <div className="max-w-lg mx-auto space-y-8 pb-32">
        <div className="glass-card rounded-3xl p-12 text-center space-y-4 border border-secondary/20 bg-secondary/5">
          <span className="material-symbols-outlined text-secondary text-6xl animate-bounce">
            check_circle
          </span>
          <h2 className="font-display text-2xl font-bold text-secondary">Day Closed!</h2>
          <p className="text-on-surface-variant text-sm">
            {date} has been recorded successfully.
          </p>
          <div className="mt-6 space-y-2 text-left max-w-xs mx-auto">
            <div className="flex justify-between text-sm">
              <span className="text-on-surface-variant">Sales</span>
              <span className="font-semibold text-primary">{fmt(salesNum)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-on-surface-variant">Expenses</span>
              <span className="font-semibold text-error">{fmt(expensesNum)}</span>
            </div>
            <div className="flex justify-between text-sm border-t border-outline-variant/20 pt-2">
              <span className="font-bold text-on-surface">Profit</span>
              <span className={`font-bold ${profit >= 0 ? "text-secondary" : "text-error"}`}>
                {fmt(profit)}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-8 pb-32">
      <div className="pb-2 border-b border-outline-variant/10">
        <h1 className="font-display text-2xl font-bold text-on-surface">Daily Closing Entry</h1>
        <p className="text-on-surface-variant text-sm">Record today&apos;s sales and expenses</p>
      </div>

      <div className="glass-card rounded-3xl p-6 md:p-8 space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider ml-1">
            Date
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => onDateChange(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl border-none bg-surface-container-low font-sans text-sm text-on-surface focus:ring-4 focus:ring-primary/10 transition-all"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider ml-1">
            Total Sales
          </label>
          <div className="relative group">
            <span className="absolute left-5 top-1/2 -translate-y-1/2 font-display text-xl font-bold text-primary">
              ₹
            </span>
            <input
              ref={salesRef}
              type="number"
              value={sales}
              onChange={(e) => setSales(e.target.value)}
              className="w-full pl-10 pr-4 py-4 rounded-2xl border-none bg-surface-container-low font-display text-2xl font-bold text-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-outline-variant"
              placeholder="0"
              step="0.01"
              inputMode="decimal"
            />
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider ml-1">
            Expenses
          </label>
          <div className="space-y-2">
            {expenseItems.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  ref={idx === expenseItems.length - 1 ? lastItemRef : undefined}
                  type="text"
                  value={item.description}
                  onChange={(e) => updateItem(idx, "description", e.target.value)}
                  className="flex-1 px-3 py-2.5 rounded-xl border-none bg-surface-container-low font-sans text-sm text-on-surface focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-outline-variant"
                  placeholder="e.g. Petrol"
                />
                <div className="relative w-[120px] flex-shrink-0">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-error">₹</span>
                  <input
                    type="number"
                    value={item.amount || ""}
                    onChange={(e) => updateItem(idx, "amount", parseFloat(e.target.value) || 0)}
                    className="w-full pl-7 pr-2 py-2.5 rounded-xl border-none bg-surface-container-low font-sans text-sm font-bold text-error focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-outline-variant"
                    placeholder="0"
                    step="0.01"
                    inputMode="decimal"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="p-2 rounded-xl text-outline hover:text-error hover:bg-error/10 transition-all flex-shrink-0"
                >
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addItem}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-primary hover:bg-primary/5 rounded-xl transition-all"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            Add Expense
          </button>
        </div>

        {expensesNum > 0 && (
          <div className="flex justify-between items-center px-4 py-3 bg-surface-container-low rounded-2xl border border-outline-variant/20">
            <span className="text-sm font-semibold text-on-surface-variant">Total Expenses</span>
            <span className="font-display text-lg font-bold text-error">{fmt(expensesNum)}</span>
          </div>
        )}

        {(salesNum > 0 || expensesNum > 0) && (
          <div className="p-4 bg-surface-container-low rounded-2xl border border-outline-variant/20">
            <div className="flex justify-between items-center">
              <span className="text-sm font-semibold text-on-surface-variant">Profit Preview</span>
              <span className={`font-display text-xl font-bold ${profit >= 0 ? "text-secondary" : "text-error"}`}>
                {profit >= 0 ? "+" : ""}{fmt(profit)}
              </span>
            </div>
            <div className="mt-2 w-full bg-outline-variant/25 h-1.5 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${profit >= 0 ? "bg-secondary" : "bg-error"}`}
                style={{
                  width: `${salesNum > 0 ? Math.min(Math.abs(profit / salesNum) * 100, 100) : 0}%`,
                }}
              ></div>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider ml-1">
            Overall Notes <span className="font-normal normal-case text-outline">(optional)</span>
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl border-none bg-surface-container-low font-sans text-sm text-on-surface focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-outline-variant"
            placeholder="Any additional notes for the day..."
            rows={2}
          />
        </div>
      </div>

      <div className="flex flex-col items-center gap-4">
        {status === "closing" && (
          <div className="flex items-center gap-2 text-sm text-on-surface-variant">
            <span className="material-symbols-outlined animate-spin">sync</span>
            Closing the day...
          </div>
        )}
        {syncResult && (
          <p className="text-sm text-error">{syncResult}</p>
        )}
        <button
          onClick={handleCloseDay}
          disabled={status !== "idle" || salesNum <= 0}
          className={`w-full max-w-md py-5 rounded-2xl font-bold text-base flex items-center justify-center gap-3 transition-all ${
            status === "idle" && salesNum > 0
              ? "bg-primary text-white hover:scale-[1.01] active:scale-[0.99] shadow-lg shadow-primary/20"
              : "bg-surface-container-high text-on-surface-variant cursor-not-allowed"
          }`}
        >
          <span className="material-symbols-outlined">verified</span>
          Close Day
        </button>
        <p className="text-xs text-outline flex items-center gap-1">
          <span className="material-symbols-outlined text-sm">lock</span>
          {salesNum <= 0
            ? "Enter sales amount to close the day"
            : "Only one closing allowed per day"}
        </p>
      </div>
    </div>
  );
}
