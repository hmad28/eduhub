// scripts/superadmin.ts
// Memberi atau mencabut akses superadmin untuk akun yang sudah terdaftar.
//   node scripts/superadmin.ts nama@contoh.id
//   node scripts/superadmin.ts nama@contoh.id --cabut
import process from "node:process";
import { existsSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

for (const envFile of [".env.local", ".env"]) {
  if (existsSync(envFile)) process.loadEnvFile(envFile);
}

const email = process.argv[2]?.trim().toLowerCase();
const revoke = process.argv.includes("--cabut");
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL belum diatur.");
  process.exit(1);
}
if (!email?.includes("@")) {
  console.error("Tulis emailnya: node scripts/superadmin.ts nama@contoh.id");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
const [user] = await sql`SELECT id FROM users WHERE lower(email) = ${email}`;
if (!user) {
  console.error("Akun dengan email itu belum ada. Daftar dulu di EduHub, lalu jalankan lagi.");
  process.exit(1);
}

if (revoke) {
  await sql`DELETE FROM user_capabilities WHERE user_id = ${user.id} AND capability = 'superadmin'`;
  console.log(`Akses superadmin ${email} dicabut.`);
} else {
  await sql`INSERT INTO user_capabilities (user_id, capability) VALUES (${user.id}, 'superadmin') ON CONFLICT DO NOTHING`;
  console.log(`${email} sekarang superadmin. Buka /admin.`);
}
