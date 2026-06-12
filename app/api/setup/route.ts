import { NextResponse } from "next/server";
import { gsheetDb } from "@/lib/gsheet-db";

export async function GET() {
  const configured = await gsheetDb.isConfigured();

  if (!configured) {
    return NextResponse.json({
      configured: false,
      message: "Google Sheets not configured. Set GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY, and GOOGLE_SHEET_ID in .env.local",
    });
  }

  try {
    await gsheetDb.init();
    return NextResponse.json({ configured: true, initialized: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ configured: true, initialized: false, error: message });
  }
}
