// Usage: npm run make-admin -- you@example.com   (register that account first)
const { Pool } = require("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
pool.query("UPDATE users SET is_admin=true WHERE email=$1", [String(process.argv[2]).toLowerCase()])
  .then((r) => console.log(r.rowCount ? "Done. Refresh the site." : "No account with that email. Register first."))
  .catch((e) => console.error(e.message))
  .finally(() => pool.end());
