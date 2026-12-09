import { createHash } from "node:crypto";
import { normalizePointName } from "./points-catalog";

// La lista de huellas históricas se incorporará únicamente con autorización expresa.
const historicalLineHashes = new Set<string>();

export function wasVerifiedInCaja(record: {
  userId: string;
  sourceSaleId: string;
  kind: string;
  serviceName: string;
  quantity: number;
}) {
  const key = [record.userId, record.sourceSaleId, record.kind, normalizePointName(record.serviceName), record.quantity].join("|");
  return historicalLineHashes.has(createHash("sha256").update(key).digest("hex"));
}
