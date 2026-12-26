import fs from "node:fs";
import { randomBytes } from "node:crypto";
if (!fs.existsSync(".env")) {
  let file = fs.readFileSync(".env.example", "utf8").replaceAll("\r\n", "\n");
  const secrets = {};
  for (const key of [
    "MYSQL_ROOT_PASSWORD",
    "MYSQL_PASSWORD",
    "DEMO_DB_PASSWORD",
    "JWT_SECRET",
    "DEMO_KEY",
    "LAB_PASSWORD",
  ]) {
    secrets[key] = randomBytes(24).toString("base64url");
    file = file.replace(key + "=\n", key + "=" + secrets[key] + "\n");
  }
  const port = process.env.MYSQL_PORT || 3306;
  file = file
    .replace("MYSQL_PORT=3306", "MYSQL_PORT=" + port)
    .replace(
      "DATABASE_URL=\n",
      "DATABASE_URL=mysql://lab:" +
        secrets.MYSQL_PASSWORD +
        "@127.0.0.1:" +
        port +
        "/humanerrorlab\n",
    )
    .replace(
      "DEMO_DATABASE_URL=\n",
      "DEMO_DATABASE_URL=mysql://mart:" +
        secrets.DEMO_DB_PASSWORD +
        "@127.0.0.1:" +
        port +
        "/demomart\n",
    );
  fs.writeFileSync(".env", file, { mode: 0o600, flag: "wx" });
}
