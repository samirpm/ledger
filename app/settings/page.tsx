"use client";

import React, { useEffect, useState } from "react";

export default function SettingsPage() {
  const [configStatus, setConfigStatus] = useState<"loading" | "configured" | "unconfigured" | "error">("loading");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    fetch("/api/setup")
      .then((res) => res.json())
      .then((data) => {
        if (data.configured) {
          setConfigStatus(data.initialized ? "configured" : "error");
          setStatusMessage(data.initialized ? "Connected" : data.error || "Failed to initialize");
        } else {
          setConfigStatus("unconfigured");
          setStatusMessage(data.message || "Not configured");
        }
      })
      .catch(() => {
        setConfigStatus("error");
        setStatusMessage("Could not reach server");
      });
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-32">
      <div className="pb-2 border-b border-outline-variant/10">
        <h1 className="font-display text-2xl font-bold text-on-surface">Settings</h1>
        <p className="text-on-surface-variant text-sm">Application preferences and backup configuration</p>
      </div>

      <section className="space-y-4">
        <h3 className="text-xs font-bold text-outline uppercase tracking-wider px-1">Google Sheets Database</h3>
        <div className="glass-card rounded-[32px] p-6 shadow-md border border-outline-variant/30">
          <div className="flex items-start gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                configStatus === "configured" ? "bg-secondary/10" : "bg-surface-container-high"
              }`}
            >
              <span
                className={`material-symbols-outlined text-2xl ${
                  configStatus === "configured" ? "text-secondary" : "text-outline"
                }`}
              >
                table_chart
              </span>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-on-surface">Google Sheets Storage</p>
              <p className="text-xs text-on-surface-variant mt-1">
                All data is stored directly in your Google Sheet. Configure via environment variables.
              </p>

              {configStatus === "loading" && (
                <p className="text-xs text-outline mt-2">Checking connection...</p>
              )}

              {configStatus === "configured" && (
                <div className="mt-4 p-3 bg-secondary/10 rounded-2xl">
                  <p className="text-xs font-semibold text-secondary flex items-center gap-1">
                    <span className="w-2 h-2 bg-secondary rounded-full status-pulse"></span>
                    {statusMessage}
                  </p>
                </div>
              )}

              {configStatus === "error" && (
                <div className="mt-4 p-3 bg-error/10 rounded-2xl">
                  <p className="text-xs font-semibold text-error">{statusMessage}</p>
                  <p className="text-[11px] text-on-surface-variant mt-1">
                    Check your .env.local configuration.
                  </p>
                </div>
              )}

              {configStatus === "unconfigured" && (
                <div className="mt-4 p-3 bg-surface-container-low rounded-2xl">
                  <p className="text-xs font-semibold text-outline">Not configured</p>
                  <p className="text-[11px] text-on-surface-variant mt-1">
                    Set GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY, and GOOGLE_SHEET_ID in .env.local.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-outline-variant/10 mt-6 pt-4 space-y-3">
            <div className="p-4 bg-surface-container-low rounded-2xl border border-outline-variant/20">
              <div className="flex justify-between items-center">
                <span className="text-xs text-on-surface-variant">Connection Status</span>
                <span
                  className={`text-xs font-bold flex items-center gap-1 ${
                    configStatus === "configured" ? "text-secondary" : "text-outline"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      configStatus === "configured"
                        ? "bg-secondary status-pulse"
                        : configStatus === "error"
                          ? "bg-error"
                          : "bg-outline"
                    }`}
                  ></span>
                  {configStatus === "configured"
                    ? "Active"
                    : configStatus === "error"
                      ? "Error"
                      : "Disconnected"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-xs font-bold text-outline uppercase tracking-wider px-1">Setup Instructions</h3>
        <div className="glass-card rounded-[32px] p-6 shadow-md border border-outline-variant/30">
          <ol className="list-decimal list-inside space-y-2 text-sm text-on-surface-variant">
            <li>Create a Google Cloud project and enable the Google Sheets API.</li>
            <li>Create a service account and download the JSON key.</li>
            <li>Create a Google Sheet and share it with the service account email.</li>
            <li>Copy the sheet ID from the URL and the key fields into .env.local.</li>
          </ol>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-xs font-bold text-outline uppercase tracking-wider px-1">Application</h3>
        <div className="glass-card rounded-[32px] p-6 shadow-md border border-outline-variant/30 space-y-4">
          <div className="flex items-center justify-between py-2">
            <span className="text-sm font-semibold text-on-surface">Version</span>
            <span className="text-sm text-on-surface-variant">0.2.0</span>
          </div>
          <div className="flex items-center justify-between py-2 border-t border-outline-variant/10">
            <span className="text-sm font-semibold text-on-surface">Data Storage</span>
            <span className="text-sm text-on-surface-variant">Google Sheets</span>
          </div>
        </div>
      </section>
    </div>
  );
}
