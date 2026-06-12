"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

interface ClosedDay {
  date: string;
  sales: number;
  expenses: number;
  profit: number;
  notes: string;
}

interface MonthlySummary {
  totalSales: number;
  totalExpenses: number;
  totalProfit: number;
  daysClosed: number;
}

function MetricCard({
  title,
  value,
  icon,
  colorClass,
  chartHeights,
}: {
  title: string;
  value: string;
  icon: string;
  colorClass: string;
  chartHeights: number[];
}) {
  return (
    <div className="glass-card p-6 rounded-[24px] relative overflow-hidden group hover:scale-[1.02] transition-all duration-300">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl bg-${colorClass}/10`}>
          <span className={`material-symbols-outlined text-${colorClass}`}>
            {icon}
          </span>
        </div>
      </div>
      <p className="text-sm font-semibold text-on-surface-variant">{title}</p>
      <h3 className="font-display text-2xl font-bold text-on-surface mt-1">{value}</h3>
      <div className="mt-4 h-12 w-full flex items-end gap-[2px]">
        {chartHeights.map((height, index) => (
          <div
            key={index}
            className={`flex-1 rounded-t-sm transition-all duration-300 bg-${colorClass}/20 group-hover:bg-${colorClass}/40`}
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </div>
  );
}

function getMonthName(date: Date) {
  return date.toLocaleString("default", { month: "long", year: "numeric" });
}

export default function DashboardPage() {
  const [entries, setEntries] = useState<ClosedDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);

  useEffect(() => {
    fetch("/api/data")
      .then((res) => res.json())
      .then((data) => {
        if (data.configured === false) {
          setConfigured(false);
        } else {
          setEntries(data.entries || []);
        }
        setLoading(false);
      })
      .catch(() => {
        setConfigured(false);
        setLoading(false);
      });
  }, []);

  const today = new Date().toISOString().split("T")[0];
  const todayEntry = entries.find((e) => e.date === today);

  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();
  const monthEntries = entries.filter((e) => {
    const d = new Date(e.date);
    return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
  });

  const monthlySummary: MonthlySummary = {
    totalSales: monthEntries.reduce((sum, e) => sum + e.sales, 0),
    totalExpenses: monthEntries.reduce((sum, e) => sum + e.expenses, 0),
    totalProfit: monthEntries.reduce((sum, e) => sum + e.profit, 0),
    daysClosed: monthEntries.length,
  };

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <p className="text-on-surface-variant text-sm">Loading...</p>
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="glass-card rounded-3xl p-12 text-center space-y-4 max-w-lg mx-auto mt-12">
        <span className="material-symbols-outlined text-6xl text-outline">table_chart</span>
        <h2 className="font-display text-xl font-bold text-on-surface">Google Sheets Not Configured</h2>
        <p className="text-sm text-on-surface-variant">
          Set up your Google Sheets connection in the .env.local file to get started.
          You need GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY, and GOOGLE_SHEET_ID.
        </p>
        <Link
          href="/settings"
          className="inline-block px-6 py-3 bg-primary text-white rounded-2xl font-bold text-sm hover:scale-[1.02] transition-all"
        >
          Go to Settings
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <MetricCard
          title="Today's Sales"
          value={todayEntry ? fmt(todayEntry.sales) : "—"}
          icon="trending_up"
          colorClass="primary"
          chartHeights={[30, 45, 35, 60, 50, 85, 100]}
        />
        <MetricCard
          title="Today's Expenses"
          value={todayEntry ? fmt(todayEntry.expenses) : "—"}
          icon="payments"
          colorClass="error"
          chartHeights={[60, 40, 55, 30, 45, 25, 50]}
        />
        <MetricCard
          title="Today's Profit"
          value={todayEntry ? fmt(todayEntry.profit) : "—"}
          icon="account_balance_wallet"
          colorClass="secondary"
          chartHeights={[20, 30, 50, 40, 70, 90, 95]}
        />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 glass-card rounded-[32px] p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h3 className="font-display text-xl font-bold text-on-surface">
                {getMonthName(new Date())} Summary
              </h3>
              <p className="text-on-surface-variant text-sm">
                {monthlySummary.daysClosed} day{monthlySummary.daysClosed !== 1 ? "s" : ""} closed
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6">
            <div className="p-4 bg-surface-container-low rounded-2xl">
              <p className="text-xs text-on-surface-variant font-semibold">Total Sales</p>
              <p className="font-display text-2xl font-bold text-primary mt-1">
                {fmt(monthlySummary.totalSales)}
              </p>
            </div>
            <div className="p-4 bg-surface-container-low rounded-2xl">
              <p className="text-xs text-on-surface-variant font-semibold">Total Expenses</p>
              <p className="font-display text-2xl font-bold text-error mt-1">
                {fmt(monthlySummary.totalExpenses)}
              </p>
            </div>
            <div className="p-4 bg-surface-container-low rounded-2xl">
              <p className="text-xs text-on-surface-variant font-semibold">Total Profit</p>
              <p className="font-display text-2xl font-bold text-secondary mt-1">
                {fmt(monthlySummary.totalProfit)}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="glass-card rounded-[32px] p-6">
            <h4 className="font-bold text-on-surface mb-4">Quick Actions</h4>
            <div className="space-y-3">
              <Link
                href="/closing"
                className="flex items-center gap-3 p-3 bg-primary/10 text-primary rounded-xl font-semibold text-sm hover:bg-primary/20 transition-all"
              >
                <span className="material-symbols-outlined">verified</span>
                Close Today&apos;s Day
              </Link>
              <Link
                href="/reports"
                className="flex items-center gap-3 p-3 bg-surface-container-low rounded-xl text-on-surface font-semibold text-sm hover:bg-surface-container-high transition-all"
              >
                <span className="material-symbols-outlined text-secondary">analytics</span>
                View Reports
              </Link>
              <Link
                href="/settings"
                className="flex items-center gap-3 p-3 bg-surface-container-low rounded-xl text-on-surface font-semibold text-sm hover:bg-surface-container-high transition-all"
              >
                <span className="material-symbols-outlined text-outline">settings</span>
                Settings
              </Link>
            </div>
          </div>

          <div className="bg-primary p-6 rounded-[32px] text-white shadow-xl shadow-primary/20 relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
            <h4 className="font-bold mb-1">Business Health</h4>
            <p className="text-xs text-white/70 mb-4">
              {monthlySummary.totalProfit >= 0 ? "Profitable" : "Loss Making"}
            </p>
            <div className="w-full bg-white/20 h-2 rounded-full mb-4">
              <div
                className="bg-secondary-container h-full rounded-full"
                style={{
                  width: `${Math.min(
                    monthlySummary.totalSales > 0
                      ? (monthlySummary.totalProfit / monthlySummary.totalSales) * 100
                      : 0,
                    100
                  )}%`,
                }}
              ></div>
            </div>
          </div>
        </div>
      </section>

      {entries.length > 0 && (
        <section>
          <h3 className="font-display text-xl font-bold text-on-surface mb-6">Recent Closed Days</h3>
          <div className="glass-card rounded-[32px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container-low/50">
                  <tr>
                    <th className="px-6 py-4 text-xs font-bold text-outline uppercase tracking-wider">Date</th>
                    <th className="px-6 py-4 text-xs font-bold text-outline uppercase tracking-wider">Sales</th>
                    <th className="px-6 py-4 text-xs font-bold text-outline uppercase tracking-wider">Expenses</th>
                    <th className="px-6 py-4 text-xs font-bold text-outline uppercase tracking-wider">Profit</th>
                    <th className="px-6 py-4 text-xs font-bold text-outline uppercase tracking-wider">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {entries.slice(0, 10).map((entry, idx) => (
                    <tr key={idx} className="hover:bg-primary/5 transition-all duration-200">
                      <td className="px-6 py-4 font-semibold text-on-surface text-sm">{entry.date}</td>
                      <td className="px-6 py-4 font-semibold text-primary text-sm">{fmt(entry.sales)}</td>
                      <td className="px-6 py-4 font-semibold text-error text-sm">{fmt(entry.expenses)}</td>
                      <td className="px-6 py-4 font-semibold text-secondary text-sm">{fmt(entry.profit)}</td>
                      <td className="px-6 py-4 text-on-surface-variant text-xs max-w-[200px] truncate">
                        {entry.notes || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
