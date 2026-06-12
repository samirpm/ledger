const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];

interface ClosureRow {
  date: string;
  sales: number;
  expenses: number;
  profit: number;
  notes: string;
  expenseItems: { description: string; amount: number }[];
  closedAt: string;
}

function getConfig() {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL || "";
  const privateKey = (process.env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n");
  const sheetId = process.env.GOOGLE_SHEET_ID || "";
  return { clientEmail, privateKey, sheetId };
}

function base64UrlEncode(buf: ArrayBuffer): string {
  const base64 = Buffer.from(buf).toString("base64");
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function getAccessToken(): Promise<string> {
  const { clientEmail, privateKey } = getConfig();

  const header = { alg: "RS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: clientEmail,
    scope: SCOPES.join(" "),
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };

  const encoder = new TextEncoder();
  const headerB64 = base64UrlEncode(encoder.encode(JSON.stringify(header)).buffer);
  const payloadB64 = base64UrlEncode(encoder.encode(JSON.stringify(payload)).buffer);
  const toSign = `${headerB64}.${payloadB64}`;

  let key: CryptoKey;
  try {
    key = await crypto.subtle.importKey(
      "pkcs8",
      pemToBuf(privateKey),
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"]
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    throw new Error(
      `crypto.subtle.importKey failed: ${msg}. Ensure GOOGLE_PRIVATE_KEY is a valid PKCS#8 PEM (from service account JSON), with \\n as newlines. First 80 chars: ${privateKey.substring(0, 80)}...`
    );
  }

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    encoder.encode(toSign)
  );

  const jwt = `${toSign}.${base64UrlEncode(signature)}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      assertion: jwt,
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Token request failed: ${res.status} ${body}`);
  }

  const data = await res.json();
  return data.access_token;
}

function pemToBuf(pem: string): ArrayBuffer {
  const cleaned = pem
    .replace(/-----BEGIN[\s\w]+PRIVATE KEY-----/g, "")
    .replace(/-----END[\s\w]+PRIVATE KEY-----/g, "")
    .replace(/\s/g, "");
  const buf = Buffer.from(cleaned, "base64");
  if (buf.length === 0) {
    throw new Error("Private key is empty after parsing PEM. Check GOOGLE_PRIVATE_KEY format.");
  }
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

async function readSheetRange(
  accessToken: string,
  sheetId: string,
  range: string
): Promise<string[][]> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(range)}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 404 || res.status === 400) {
    return [];
  }

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Read failed: ${res.status} ${body}`);
  }

  const data = await res.json();
  return data.values || [];
}

async function appendToSheet(
  accessToken: string,
  sheetId: string,
  range: string,
  values: (string | number)[][]
): Promise<void> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ values }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Append failed: ${res.status} ${body}`);
  }
}

async function updateSheetRange(
  accessToken: string,
  sheetId: string,
  range: string,
  values: (string | number)[][]
): Promise<void> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ values }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Update failed: ${res.status} ${body}`);
  }
}

const SHEET_NAME = "Daily Closings";
const HEADERS = ["Date", "Sales", "Expenses", "Profit", "Notes", "ExpenseItems", "CreatedAt"];

export const gsheetDb = {
  async isConfigured(): Promise<boolean> {
    const { clientEmail, privateKey, sheetId } = getConfig();
    return !!(clientEmail && privateKey && sheetId);
  },

  async init(): Promise<void> {
    const { sheetId } = getConfig();
    const token = await getAccessToken();

    const infoUrl = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}?fields=sheets.properties.title`;
    const infoRes = await fetch(infoUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!infoRes.ok) {
      throw new Error("Spreadsheet not found. Check GOOGLE_SHEET_ID.");
    }

    const info = await infoRes.json();
    const sheets: { properties: { title: string } }[] = info.sheets || [];
    const hasSheet = sheets.some(
      (s) => s.properties.title === SHEET_NAME
    );

    if (!hasSheet) {
      const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}:batchUpdate`;
      const metaRes = await fetch(metaUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requests: [
            {
              addSheet: {
                properties: {
                  title: SHEET_NAME,
                  gridProperties: { frozenRowCount: 1 },
                },
              },
            },
          ],
        }),
      });

      if (!metaRes.ok) {
        const body = await metaRes.text();
        if (!body.includes("already exists")) {
          throw new Error(`Create sheet failed: ${metaRes.status} ${body}`);
        }
      }
    }

    const existingRows = await readSheetRange(
      token,
      sheetId,
      `${SHEET_NAME}!A1:G1`
    );
    if (existingRows.length === 0) {
      await updateSheetRange(token, sheetId, `${SHEET_NAME}!A1:G1`, [HEADERS]);
    }
  },

  async getAll(): Promise<ClosureRow[]> {
    const { sheetId } = getConfig();
    const token = await getAccessToken();
    const rows = await readSheetRange(token, sheetId, `${SHEET_NAME}!A2:G`);

    return rows
      .filter((row) => row[0] && row[0].trim())
      .map((row) => {
        let expenseItems: { description: string; amount: number }[] = [];
        try {
          expenseItems = row[5] ? JSON.parse(row[5]) : [];
        } catch {
          expenseItems = [];
        }
        return {
          date: row[0],
          sales: parseFloat(row[1]) || 0,
          expenses: parseFloat(row[2]) || 0,
          profit: parseFloat(row[3]) || 0,
          notes: row[4] || "",
          expenseItems,
          closedAt: row[6] || "",
        };
      });
  },

  async getByDate(date: string): Promise<ClosureRow | null> {
    const all = await this.getAll();
    return all.find((r) => r.date === date) || null;
  },

  async insert(data: ClosureRow): Promise<void> {
    const { sheetId } = getConfig();
    const token = await getAccessToken();
    await appendToSheet(token, sheetId, `${SHEET_NAME}!A:G`, [
      [
        data.date,
        data.sales,
        data.expenses,
        data.profit,
        data.notes,
        JSON.stringify(data.expenseItems),
        data.closedAt,
      ],
    ]);
  },
};
