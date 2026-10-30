import { createHash, createHmac, randomBytes } from "node:crypto";

export interface SignRequestParams {
  method: string;
  /** Path + query string persis seperti dikirim, mis. "/api/v1/career/jobs?page=2". */
  pathWithQuery: string;
  /** Body mentah; string kosong untuk GET. */
  body: string;
  key: string;
  secret: string;
  timestamp?: string;
  nonce?: string;
}

export interface SignedHeaders {
  "X-Career-Key": string;
  "X-Career-Timestamp": string;
  "X-Career-Nonce": string;
  "X-Career-Signature": string;
}

/**
 * Signature = hex HMAC-SHA256(secret, "{timestamp}\n{nonce}\n{METHOD}\n{path+query}\n{sha256hex(body)}").
 *
 * Sesuai kontrak HRIS (docs/career-api/README.md bagian 3): timestamp = detik unix (bukan milidetik),
 * nonce = 16 byte acak dalam hex (32 karakter), METHOD huruf besar, hash body & signature dalam hex huruf kecil.
 * Setiap percobaan request wajib ditandatangani ulang (timestamp & nonce baru).
 */
export function signRequest(params: SignRequestParams): SignedHeaders {
  const timestamp = params.timestamp ?? Math.floor(Date.now() / 1000).toString();
  const nonce = params.nonce ?? randomBytes(16).toString("hex");
  const bodyHash = createHash("sha256").update(params.body, "utf8").digest("hex");
  const payload = [timestamp, nonce, params.method.toUpperCase(), params.pathWithQuery, bodyHash].join("\n");
  const signature = createHmac("sha256", params.secret).update(payload, "utf8").digest("hex");

  return {
    "X-Career-Key": params.key,
    "X-Career-Timestamp": timestamp,
    "X-Career-Nonce": nonce,
    "X-Career-Signature": signature,
  };
}
