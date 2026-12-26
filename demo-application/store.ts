import "dotenv/config";
import mysql from "mysql2/promise";
import { randomUUID } from "node:crypto";
const url = new URL(process.env.DEMO_DATABASE_URL!);
if (url.pathname !== "/demomart")
  throw Error("Use the isolated demomart database");
export const pool = mysql.createPool({
  uri: url.href,
  allowPublicKeyRetrieval: ["127.0.0.1", "localhost", "mysql"].includes(
    url.hostname,
  ),
});
export async function init() {
  await pool.query(
    "CREATE TABLE IF NOT EXISTS shoppers (id CHAR(36) PRIMARY KEY,email VARCHAR(191) UNIQUE,password VARCHAR(100),mode VARCHAR(10),state JSON,updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, INDEX(updated))",
  );
  await pool.query(
    "DELETE FROM shoppers WHERE email IS NULL AND updated<NOW()-INTERVAL 1 DAY",
  );
}
export function fresh() {
  return {
    cart: [0],
    orders: [] as number[],
    feedback: [] as string[],
    name: "Sample shopper",
    address: "Dhaka",
    draft: "",
    revision: 0,
    expired: false,
  };
}
export async function create(
  mode: string,
  email: string | null = null,
  password: string | null = null,
) {
  const id = randomUUID();
  await pool.execute(
    "INSERT INTO shoppers(id,email,password,mode,state) VALUES (?,?,?,?,?)",
    [id, email, password, mode, JSON.stringify(fresh())],
  );
  return id;
}
export async function change(
  id: string,
  action: string,
  text: string,
  version: number,
  item: number,
  slow: boolean,
) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute<mysql.RowDataPacket[]>(
      "SELECT mode,state FROM shoppers WHERE id=? FOR UPDATE",
      [id],
    );
    if (!rows[0]) throw Error("Session ended");
    const { state: s, mode } = rows[0] as {
      state: ReturnType<typeof fresh>;
      mode: string;
    };
    const broken = mode === "Defect";
    let message = "";
    if (action === "reset" || action === "Corrected" || action === "Defect") {
      Object.assign(s, fresh());
    } else if (s.expired && action !== "read") message = "Sign in again";
    else
      switch (action) {
        case "add":
          if (s.cart.length < 50) s.cart.push(item);
          break;
        case "remove":
          s.cart.splice(item, 1);
          break;
        case "draft":
          s.draft = text;
          message = "Saved";
          break;
        case "expire":
          s.expired = true;
          break;
        case "name":
        case "address":
          if (s.revision !== version && !broken) message = "Conflict";
          else {
            s[action] = text;
            s.revision++;
            message = "Saved";
          }
          break;
        case "pay":
        case "retry":
        case "repeat":
          if (!s.orders.length || (broken && (action !== "repeat" || slow))) {
            if (s.orders.length < 20) s.orders.push(Date.now());
          }
          message = "Payment simulated";
          break;
        case "send":
          if (s.feedback.length < 50 && (broken || !s.feedback.includes(text)))
            s.feedback.push(text);
          break;
      }
    const next = ["Corrected", "Defect"].includes(action) ? action : mode;
    if (action !== "read")
      await conn.execute("UPDATE shoppers SET state=?,mode=? WHERE id=?", [
        JSON.stringify(s),
        next,
        id,
      ]);
    await conn.commit();
    return { ...s, mode: next, message };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
