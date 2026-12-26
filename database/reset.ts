import { pool, init } from "../demo-application/store";
await init();
await pool.execute("DELETE FROM shoppers WHERE email IS NULL");
await pool.end();
