"use client";

import React, { useState, useEffect, useMemo } from "react";

type Period = "Daily" | "Weekly" | "Monthly" | "Yearly";

interface ClosureRow {
  date: string;
  sales: number;
  expenses: number;
  profit: number;
}

function getPeriodRange(tab: Period): string {
  const now = new Date();
  switch (tab) {
    case "Daily":
      return now.toISOString().split("T")[0];
    case "Weekly": {
      const d = new Date(now);
      d.setDate(d.getDate() - 7);
      return d.toISOString().split("T")[0];
    }
    case "Monthly": {
      const d = new Date(now.getFullYear(), now.getMonth(), 1);
      return d.toISOString().split("T")[0];
    }
    case "Yearly": {
      return `${now.getFullYear()}-01-01`;
    }
  }
}

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<Period>("Monthly");
  const [entries, setEntries] = useState<ClosureRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/data")
      .then((res) => res.json())
      .then((data) => {
        setEntries(data.entries || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const start = getPeriodRange(activeTab);
    return entries.filter((e) => e.date >= start);
  }, [entries, activeTab]);

  const totals = useMemo(() => {
    const totalSales = filtered.reduce((s, e) => s + e.sales, 0);
    const totalExpenses = filtered.reduce((s, e) => s + e.expenses, 0);
    const totalProfit = totalSales - totalExpenses;
    const count = filtered.length;
    return { totalSales, totalExpenses, totalProfit, count };
  }, [filtered]);

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <p className="text-on-surface-variant text-sm">Loading...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-on-surface">Reports</h1>
          <p className="text-on-surface-variant text-sm">
            {totals.count} day{totals.count !== 1 ? "s" : ""} recorded
          </p>
        </div>
        <div className="flex bg-surface-container rounded-xl p-1">
          {(["Daily", "Weekly", "Monthly", "Yearly"] as const).map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  active ? "bg-white shadow-sm text-primary" : "text-on-surface-variant hover:bg-white/50"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-3xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-on-surface">payments</span>
          </div>
          <p className="text-xs font-bold text-outline uppercase tracking-wider mb-2">Total Sales</p>
          <h3 className="font-display text-[32px] font-bold text-primary mb-2">{fmt(totals.totalSales)}</h3>
          {totals.count > 0 && (
            <p className="text-xs text-outline">
              Avg {fmt(Math.round(totals.totalSales / totals.count))} / day
            </p>
          )}
        </div>

        <div className="glass-card p-6 rounded-3xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-on-surface">receipt_long</span>
          </div>
          <p className="text-xs font-bold text-outline uppercase tracking-wider mb-2">Total Expenses</p>
          <h3 className="font-display text-[32px] font-bold text-error mb-2">{fmt(totals.totalExpenses)}</h3>
          {totals.count > 0 && (
            <p className="text-xs text-outline">
              Avg {fmt(Math.round(totals.totalExpenses / totals.count))} / day
            </p>
          )}
        </div>

        <div className="glass-card p-6 rounded-3xl relative overflow-hidden group bg-primary text-white shadow-xl shadow-primary/20">
          <div className="absolute top-0 right-0 p-4 opacity-20">
            <span className="material-symbols-outlined text-6xl">savings</span>
          </div>
          <p className="text-xs font-bold opacity-75 uppercase tracking-wider mb-2">Total Profit</p>
          <h3 className="font-display text-[32px] font-bold mb-2">{fmt(totals.totalProfit)}</h3>
          {totals.totalSales > 0 && (
            <p className="text-xs opacity-75">
              Margin: {((totals.totalProfit / totals.totalSales) * 100).toFixed(1)}%
            </p>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 glass-card p-6 md:p-8 rounded-3xl">
          <div className="flex justify-between items-center mb-8 gap-4">
            <div>
              <h4 className="font-display text-lg font-bold text-on-surface">Performance</h4>
              <p className="text-on-surface-variant text-sm">{activeTab} breakdown</p>
            </div>
          </div>
          <div className="h-64 w-full relative flex items-end justify-between px-2 pt-10 group">
            <div className="absolute inset-0 flex flex-col justify-between pt-10 pb-8 pointer-events-none">
              <div className="border-t border-outline-variant/30 w-full"></div>
              <div className="border-t border-outline-variant/30 w-full"></div>
              <div className="border-t border-outline-variant/30 w-full"></div>
              <div className="border-t border-outline-variant/30 w-full"></div>
            </div>
            <svg className="absolute inset-x-0 bottom-8 h-48 w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
              <path d="M0,80 Q10,75 20,60 T40,40 T60,50 T80,20 T100,30 L100,100 L0,100 Z" fill="url(#reportGrad)" fillOpacity="0.15" />
              <path d="M0,80 Q10,75 20,60 T40,40 T60,50 T80,20 T100,30" fill="none" stroke="#3525cd" strokeWidth="2.5" />
              <defs>
                <linearGradient id="reportGrad" x1="0%" x2="0%" y1="0%" y2="100%">
                  <stop offset="0%" style={{ stopColor: "#3525cd", stopOpacity: 0.8 }} />
                  <stop offset="100%" style={{ stopColor: "#3525cd", stopOpacity: 0 }} />
                </linearGradient>
              </defs>
            </svg>
            <div className="w-full absolute bottom-0 flex justify-between text-outline text-[10px] font-bold tracking-wider">
              {filtered.slice(0, 7).map((_, i) => (
                <span key={i}>D{i + 1}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="glass-card p-6 md:p-8 rounded-3xl flex flex-col justify-between">
          <div>
            <h4 className="font-display text-lg font-bold text-on-surface mb-6">Summary</h4>
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-on-surface">Sales</span>
                  <span className="font-bold text-primary">{fmt(totals.totalSales)}</span>
                </div>
                <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full"
                    style={{
                      width: `${totals.totalSales + totals.totalExpenses > 0
                        ? (totals.totalSales / (totals.totalSales + totals.totalExpenses)) * 100
                        : 0}%`,
                    }}
                  ></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-on-surface">Expenses</span>
                  <span className="font-bold text-error">{fmt(totals.totalExpenses)}</span>
                </div>
                <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                  <div
                    className="h-full bg-error rounded-full"
                    style={{
                      width: `${totals.totalSales + totals.totalExpenses > 0
                        ? (totals.totalExpenses / (totals.totalSales + totals.totalExpenses)) * 100
                        : 0}%`,
                    }}
                  ></div>
                </div>
              </div>
              <div className="pt-4 border-t border-outline-variant/10">
                <div className="flex justify-between text-sm font-bold">
                  <span className="text-on-surface">Profit Margin</span>
                  <span className={totals.totalProfit >= 0 ? "text-secondary" : "text-error"}>
                    {totals.totalSales > 0
                      ? `${((totals.totalProfit / totals.totalSales) * 100).toFixed(1)}%`
                      : "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {filtered.length > 0 && (
        <section className="glass-card rounded-3xl overflow-hidden">
          <div className="p-6 bg-white/40 border-b border-outline-variant/10">
            <h4 className="font-display text-lg font-bold text-on-surface">Day-wise Breakdown</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low/50">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold text-outline uppercase tracking-wider">Date</th>
                  <th className="px-6 py-4 text-xs font-bold text-outline uppercase tracking-wider">Sales</th>
                  <th className="px-6 py-4 text-xs font-bold text-outline uppercase tracking-wider">Expenses</th>
                  <th className="px-6 py-4 text-xs font-bold text-outline uppercase tracking-wider">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {filtered.map((entry, idx) => (
                  <tr key={idx} className="hover:bg-primary/5 transition-all duration-200">
                    <td className="px-6 py-4 font-semibold text-on-surface text-sm">{entry.date}</td>
                    <td className="px-6 py-4 font-semibold text-primary text-sm">{fmt(entry.sales)}</td>
                    <td className="px-6 py-4 font-semibold text-error text-sm">{fmt(entry.expenses)}</td>
                    <td className={`px-6 py-4 font-semibold text-sm ${entry.profit >= 0 ? "text-secondary" : "text-error"}`}>
                      {fmt(entry.profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {filtered.length === 0 && (
        <div className="glass-card rounded-3xl p-12 text-center">
          <span className="material-symbols-outlined text-4xl text-outline mb-4">analytics</span>
          <p className="text-on-surface-variant text-sm">No data for this period. Close a day to see reports.</p>
        </div>
      )}
    </div>
  );
}
