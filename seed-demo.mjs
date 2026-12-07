import pg from "pg";
import { randomBytes, scryptSync } from "node:crypto";
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();

function hash(pw) {
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(pw, salt, 64).toString("hex");
  return `scrypt$${salt}$${key}`;
}

const users = [
  ["demo@goparcel.in", "Demo Sender", "9812345670", "user"],
  ["priya@example.com", "Priya Sharma", "9823456781", "user"],
  ["arjun@example.com", "Arjun Mehta", "9834567892", "user"],
  ["neha@example.com", "Neha Verma", "9845678903", "user"],
  ["admin@goparcel.in", "GO PARCEL Admin", "9800000000", "admin"],
];
const ids = {};
for (const [email, name, phone, role] of users) {
  const r = await c.query(
    `INSERT INTO users (email, password_hash, name, role) VALUES ($1,$2,$3,$4)
     ON CONFLICT (email) DO UPDATE SET name=EXCLUDED.name, role=EXCLUDED.role RETURNING id`,
    [email, hash("demo1234"), name, role],
  );
  ids[email] = r.rows[0].id;
  await c.query(
    `INSERT INTO profiles (user_id, full_name, phone, city, bio, role, verified)
     VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (user_id) DO NOTHING`,
    [ids[email], name, phone, "Mumbai", "Demo account for GO PARCEL.", role, role === "admin"],
  );
}

const J = [
  [ids["priya@example.com"], "Mumbai", "400001", "Pune", "411001", "2026-12-08", "07:15", 2, 300, "train", "Travelling by Deccan Queen, can carry small parcels."],
  [ids["arjun@example.com"], "Delhi", "110001", "Jaipur", "302001", "2026-12-09", "06:00", 5, 500, "car", "Driving down NH48, boot space available."],
  [ids["neha@example.com"], "Bengaluru", "560001", "Chennai", "600001", "2026-12-10", "09:40", 1, 400, "flight", "Flying IndiGo, cabin bag only."],
  [ids["priya@example.com"], "Pune", "411001", "Nagpur", "440001", "2026-12-12", "21:30", 3, 350, "bus", "Overnight sleeper bus."],
];
const jids = [];
for (const j of J) {
  const r = await c.query(
    `INSERT INTO journeys (traveller_id, from_name, from_pin, to_name, to_pin, journey_date, departure_time, capacity_kg, charges, vehicle, notes, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'active') RETURNING id`, j);
  jids.push(r.rows[0].id);
}

const P = [
  [ids["demo@goparcel.in"], "Mumbai", "400001", "Pune", "411001", "documents", "Sealed envelope with property papers.", 0.5, "20x15x2 cm", "2026-12-08", "2026-12-09", 150, "pending"],
  [ids["demo@goparcel.in"], "Delhi", "110001", "Jaipur", "302001", "electronics", "Laptop charger and a small speaker.", 1.2, "30x20x10 cm", "2026-12-09", "2026-12-10", 400, "accepted"],
  [ids["neha@example.com"], "Bengaluru", "560001", "Chennai", "600001", "documents", "University transcripts.", 0.3, "25x18x1 cm", "2026-12-10", "2026-12-10", 200, "picked_up"],
  [ids["arjun@example.com"], "Pune", "411001", "Nagpur", "440001", "clothing", "Two kurtas, gift wrapped.", 2, "35x25x12 cm", "2026-12-05", "2026-12-06", 300, "delivered"],
];
const pids = [];
for (const p of P) {
  const r = await c.query(
    `INSERT INTO parcels (sender_id, pickup_name, pickup_pin, drop_name, drop_pin, category, description, weight_kg, dimensions, pickup_date, delivery_date, budget, status, pickup_otp, delivery_otp)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'482913','715204') RETURNING id`, p);
  pids.push(r.rows[0].id);
}
await c.query(`UPDATE parcels SET traveller_id=$1, journey_id=$2 WHERE id=$3`, [ids["arjun@example.com"], jids[1], pids[1]]);
await c.query(`UPDATE parcels SET traveller_id=$1, journey_id=$2, picked_up_at=now() WHERE id=$3`, [ids["neha@example.com"], jids[2], pids[2]]);
await c.query(`UPDATE parcels SET traveller_id=$1, journey_id=$2, picked_up_at=now()-interval '2 days', delivered_at=now()-interval '1 day' WHERE id=$3`, [ids["priya@example.com"], jids[3], pids[3]]);

await c.query(
  `INSERT INTO parcel_requests (parcel_id, journey_id, traveller_id, sender_id, status)
   VALUES ($1,$2,$3,$4,'pending') ON CONFLICT DO NOTHING`,
  [pids[0], jids[0], ids["priya@example.com"], ids["demo@goparcel.in"]],
);

for (const [pid, st, note] of [
  [pids[1], "created", "Parcel posted"],
  [pids[1], "accepted", "Arjun Mehta accepted the delivery"],
  [pids[2], "created", "Parcel posted"],
  [pids[2], "accepted", "Neha Verma accepted the delivery"],
  [pids[2], "picked_up", "Pickup OTP verified"],
  [pids[3], "created", "Parcel posted"],
  [pids[3], "accepted", "Priya Sharma accepted the delivery"],
  [pids[3], "picked_up", "Pickup OTP verified"],
  [pids[3], "delivered", "Delivery OTP verified"],
]) {
  await c.query(`INSERT INTO status_events (parcel_id, status, note) VALUES ($1,$2,$3)`, [pid, st, note]);
}

console.log("seeded", Object.keys(ids).length, "users,", jids.length, "journeys,", pids.length, "parcels");
await c.end();
