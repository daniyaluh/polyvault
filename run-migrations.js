// Temporary script to run all migrations against Supabase Postgres
const { Client } = require("pg");
const fs = require("fs");
const path = require("path");

const connectionString = "postgresql://postgres:5CcQg8CDjBXPEU7r@db.mglqklkszuahmvgnomjx.supabase.co:5432/postgres";

const migrations = [
  { name: "schema.sql", file: path.join(__dirname, "supabase", "schema.sql") },
  { name: "001_add_admin_role.sql", file: path.join(__dirname, "supabase", "migrations", "001_add_admin_role.sql") },
  { name: "002_dynamic_categories.sql", file: path.join(__dirname, "supabase", "migrations", "002_dynamic_categories.sql") },
  { name: "003_wishlist_and_preview_images.sql", file: path.join(__dirname, "supabase", "migrations", "003_wishlist_and_preview_images.sql") },
];

async function run() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 30000,
  });
  
  try {
    console.log("Connecting to Supabase Postgres...");
    await client.connect();
    console.log("Connected!\n");

    for (const migration of migrations) {
      console.log(`--- Running: ${migration.name} ---`);
      const sql = fs.readFileSync(migration.file, "utf-8");
      try {
        await client.query(sql);
        console.log(`OK ${migration.name} — SUCCESS\n`);
      } catch (err) {
        console.log(`WARN ${migration.name} — ${err.message}\n`);
      }
    }

    // Verify tables exist
    console.log("--- Verifying tables ---");
    const { rows } = await client.query(`
      SELECT tablename FROM pg_tables 
      WHERE schemaname = 'public' 
      ORDER BY tablename
    `);
    console.log("Tables:", rows.map(r => r.tablename).join(", "));

  } catch (err) {
    console.error("Connection error:", err.message);
  } finally {
    await client.end();
    console.log("\nDone.");
  }
}

run();
