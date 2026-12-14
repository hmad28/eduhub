// lib/db/index.ts
import { neon, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzleServerless } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

// Klien HTTP stateless untuk rute baca/tulis tunggal lama (kompatibilitas UjianKu klasik).
const sqlClient = neon(databaseUrl ?? "postgresql://invalid:invalid@localhost/invalid");
export const db = drizzleHttp(sqlClient, { schema });

// Klien Pool WebSocket transaksional untuk alur atomik EduHub (lock baris, job lease, publish, XP).
let poolInstance: Pool | null = null;
let txDbInstance: ReturnType<typeof drizzleServerless<typeof schema>> | null = null;

function getTxDb() {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL belum diatur di environment");
  }
  if (!poolInstance || !txDbInstance) {
    poolInstance = new Pool({ connectionString: databaseUrl });
    txDbInstance = drizzleServerless(poolInstance, { schema });
  }
  return txDbInstance;
}

export type DbTx = Parameters<
  Parameters<ReturnType<typeof drizzleServerless<typeof schema>>["transaction"]>[0]
>[0];

/**
 * Menjalankan operasi di dalam transaksi PostgreSQL interaktif nyata
 * (mendukung SELECT ... FOR UPDATE SKIP LOCKED dan rollback atomik).
 * Jangan pernah melakukan panggilan jaringan eksternal (AI/HTTP) di dalam callback ini.
 */
export async function withTransaction<T>(fn: (tx: DbTx) => Promise<T>): Promise<T> {
  return getTxDb().transaction(fn);
}

export * from "./schema";
