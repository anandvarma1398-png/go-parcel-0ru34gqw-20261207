import {
  pgTable,
  uuid,
  text,
  timestamp,
  index,
  bigint,
  boolean,
  real,
  date,
  jsonb,
  integer,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ─────────────────────────────────────────────────────────────────────────────
// SYSTEM TABLE — managed by the scaffold. The Agent MUST NOT redefine or drop
// the auth columns here; it only ADDS business tables below.
// ─────────────────────────────────────────────────────────────────────────────
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"), // null for SSO-linked users (future)
  name: text("name"),
  role: text("role").notNull().default("user"), // 'user' | 'admin'
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// SYSTEM TABLE — managed by the scaffold, written by server/_core/storage.ts.
export const files = pgTable(
  "files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull().unique(),
    ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    size: bigint("size", { mode: "number" }).notNull(),
    contentType: text("content_type"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("files_owner_idx").on(t.ownerId), index("files_created_idx").on(t.createdAt)],
);

// ─────────────────────────────────────────────────────────────────────────────
// BUSINESS TABLES — GO PARCEL
// ─────────────────────────────────────────────────────────────────────────────

/** One row per user. Holds the public-facing identity + trust flags. */
export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    phone: text("phone"),
    photoUrl: text("photo_url"),
    city: text("city"),
    bio: text("bio"),
    role: text("role").notNull().default("user"), // 'user' | 'admin'
    verified: boolean("verified").notNull().default(false),
    blocked: boolean("blocked").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("profiles_user_idx").on(t.userId)],
);

/** A traveller's published journey. */
export const journeys = pgTable(
  "journeys",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    travellerId: uuid("traveller_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fromName: text("from_name").notNull(),
    fromPin: text("from_pin"),
    toName: text("to_name").notNull(),
    toPin: text("to_pin"),
    journeyDate: date("journey_date", { mode: "string" }).notNull(),
    departureTime: text("departure_time"),
    capacityKg: real("capacity_kg").notNull().default(5),
    charges: real("charges").notNull().default(0),
    vehicle: text("vehicle"),
    notes: text("notes"),
    status: text("status").notNull().default("active"), // active | full | completed | cancelled
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("journeys_traveller_idx").on(t.travellerId),
    index("journeys_date_idx").on(t.journeyDate),
    index("journeys_status_idx").on(t.status),
  ],
);

/** A sender's parcel request. */
export const parcels = pgTable(
  "parcels",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    pickupName: text("pickup_name").notNull(),
    pickupPin: text("pickup_pin"),
    dropName: text("drop_name").notNull(),
    dropPin: text("drop_pin"),
    category: text("category").notNull(),
    description: text("description"),
    /** Free-text note from the sender, shown to the traveller before they accept. */
    senderNote: text("sender_note"),
    weightKg: real("weight_kg").notNull().default(1),
    dimensions: text("dimensions"),
    pickupDate: date("pickup_date", { mode: "string" }),
    deliveryDate: date("delivery_date", { mode: "string" }),
    budget: real("budget").notNull().default(0),
    photoUrls: jsonb("photo_urls").$type<string[]>().notNull().default([]),
    status: text("status").notNull().default("pending"),
    // pending | accepted | picked_up | in_transit | delivered | cancelled
    travellerId: uuid("traveller_id").references(() => users.id, { onDelete: "set null" }),
    journeyId: uuid("journey_id").references(() => journeys.id, { onDelete: "set null" }),
    pickupOtp: text("pickup_otp").notNull(),
    deliveryOtp: text("delivery_otp").notNull(),
    pickedUpAt: timestamp("picked_up_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("parcels_sender_idx").on(t.senderId),
    index("parcels_traveller_idx").on(t.travellerId),
    index("parcels_status_idx").on(t.status),
  ],
);

/** A traveller's bid/request against a parcel (or a sender's request against a journey). */
export const parcelRequests = pgTable(
  "parcel_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    parcelId: uuid("parcel_id")
      .notNull()
      .references(() => parcels.id, { onDelete: "cascade" }),
    journeyId: uuid("journey_id")
      .notNull()
      .references(() => journeys.id, { onDelete: "cascade" }),
    travellerId: uuid("traveller_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("pending"), // pending | accepted | rejected | withdrawn
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("requests_parcel_idx").on(t.parcelId),
    index("requests_journey_idx").on(t.journeyId),
    index("requests_traveller_idx").on(t.travellerId),
    index("requests_sender_idx").on(t.senderId),
    uniqueIndex("requests_unique_pair").on(t.parcelId, t.journeyId),
  ],
);

/** In-app chat, scoped to one parcel. */
export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    parcelId: uuid("parcel_id")
      .notNull()
      .references(() => parcels.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("messages_parcel_idx").on(t.parcelId, t.createdAt)],
);

/** Append-only audit trail of parcel status changes. */
export const statusEvents = pgTable(
  "status_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    parcelId: uuid("parcel_id")
      .notNull()
      .references(() => parcels.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("status_events_parcel_idx").on(t.parcelId, t.createdAt)],
);

/** In-app notifications. */
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body"),
    link: text("link"),
    read: boolean("read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)],
);

/** Abuse reports raised by users. */
export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reporterId: uuid("reporter_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetUserId: uuid("target_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    parcelId: uuid("parcel_id").references(() => parcels.id, { onDelete: "set null" }),
    reason: text("reason").notNull(),
    details: text("details"),
    status: text("status").notNull().default("open"), // open | resolved | dismissed
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reports_status_idx").on(t.status), index("reports_target_idx").on(t.targetUserId)],
);

/** Reference data: India states / districts / cities / towns / villages + PIN codes. */
export const locations = pgTable(
  "locations",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
    district: text("district"),
    state: text("state").notNull(),
    pin: text("pin"),
    type: text("type").notNull().default("town"), // village | town | city | metro
    lat: real("lat"),
    lng: real("lng"),
  },
  (t) => [
    index("locations_name_idx").on(t.name),
    index("locations_pin_idx").on(t.pin),
    index("locations_state_idx").on(t.state),
  ],
);
