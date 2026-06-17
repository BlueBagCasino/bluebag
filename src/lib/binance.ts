import crypto from "crypto";

const BASE_URL = "https://api.binance.com";
const API_KEY = process.env.BINANCE_API_KEY!;
const API_SECRET = process.env.BINANCE_API_SECRET!;

function sign(queryString: string): string {
  return crypto
    .createHmac("sha256", API_SECRET)
    .update(queryString)
    .digest("hex");
}

function buildQuery(params: Record<string, string | number>): string {
  return new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)]),
  ).toString();
}

export async function binanceRequest<T>(
  method: "GET" | "POST",
  path: string,
  params: Record<string, string | number> = {},
): Promise<T> {
  const timestamp = Date.now();
  const queryParams = { ...params, timestamp };
  const queryString = buildQuery(queryParams);
  const signature = sign(queryString);
  const fullQuery = `${queryString}&signature=${signature}`;

  const url =
    method === "GET"
      ? `${BASE_URL}${path}?${fullQuery}`
      : `${BASE_URL}${path}`;

  const options: RequestInit = {
    method,
    headers: {
      "X-MBX-APIKEY": API_KEY,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    ...(method === "POST" ? { body: fullQuery } : {}),
  };

  const response = await fetch(url, options);

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Binance API error ${response.status}: ${err}`);
  }

  return response.json() as Promise<T>;
}

/**
 * Get a deposit address for a given coin and network from the personal account.
 */
export async function getDepositAddress(
  coin: string,
  network: string,
): Promise<{ address: string; coin: string; network: string; memo?: string }> {
  return binanceRequest("GET", "/sapi/v1/capital/deposit/address", {
    coin,
    network,
  });
}

/**
 * Get recent deposit history, optionally filtered by coin.
 */
export async function getDepositHistory(
  coin?: string,
  startTime?: number,
): Promise<
  Array<{
    amount: string;
    coin: string;
    network: string;
    status: number;
    address: string;
    txId: string;
    insertTime: number;
  }>
> {
  const params: Record<string, string | number> = { limit: 50 };
  if (coin) params.coin = coin;
  if (startTime) params.startTime = startTime;
  return binanceRequest("GET", "/sapi/v1/capital/deposit/hisrec", params);
}
