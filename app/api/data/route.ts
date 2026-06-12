import { NextRequest, NextResponse } from "next/server";
import { gsheetDb } from "@/lib/gsheet-db";

export async function GET(request: NextRequest) {
  if (!(await gsheetDb.isConfigured())) {
    return NextResponse.json({ configured: false, entries: [] });
  }

  try {
    const date = request.nextUrl.searchParams.get("date");

    if (date) {
      const entry = await gsheetDb.getByDate(date);
      return NextResponse.json({ configured: true, entry });
    }

    const entries = await gsheetDb.getAll();
    return NextResponse.json({ configured: true, entries });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await gsheetDb.isConfigured())) {
    return NextResponse.json({ error: "Google Sheets not configured" }, { status: 501 });
  }

  try {
    const body = await request.json();
    await gsheetDb.insert(body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
