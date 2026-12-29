import { connectDatabase } from "@homespace/database";
import { config } from "./config.js";
import { createApp } from "./app.js";
import { createObjectStorage } from "./storage.js";

const { db, pool } = connectDatabase(config.databaseUrl);
const storage = createObjectStorage(config);
const app = createApp({ config, db, storage });

try {
  await storage.ensureBucket();
  await app.listen({ port: config.port, host: config.host });
} catch (error) {
  app.log.error(error);
  storage.close();
  await pool.end();
  process.exitCode = 1;
}

async function cleanFiles() {
  const { rows } = await pool.query<{storage_key:string; final:boolean}>(`
    UPDATE file_cleanup SET retry_at = now() + interval '1 minute'
    WHERE storage_key IN (
      SELECT storage_key FROM file_cleanup WHERE retry_at <= now()
      ORDER BY retry_at LIMIT 20 FOR UPDATE SKIP LOCKED
    ) RETURNING storage_key, final_check <= now() AS final`);
  await Promise.all(rows.map(async row => {
    await storage.deleteObject(row.storage_key);
    await pool.query(row.final
      ? "DELETE FROM file_cleanup WHERE storage_key = $1"
      : "UPDATE file_cleanup SET retry_at = final_check WHERE storage_key = $1", [row.storage_key]);
  }));
}

const cleanup = setInterval(() => {
  cleanFiles().catch(error => app.log.error(error, "Blueprint cleanup will retry"));
}, 3000);
cleanup.unref();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, async () => {
    clearInterval(cleanup);
    await app.close();
    storage.close();
    await pool.end();
    process.exit(0);
  });
}
