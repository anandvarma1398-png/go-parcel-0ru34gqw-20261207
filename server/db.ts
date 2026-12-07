// ── AGENT-OWNED: business data-access ────────────────────────────────────────
// All queries live here; routers stay thin. Every user-scoped query filters by
// the caller's id, and every cross-user read is explicit about why it is safe.
import { and, asc, count, desc, eq, gte, ilike, inArray, ne, or, sql } from "drizzle-orm";
import { db } from "./_core/db";
import {
  journeys,
  locations,
  messages,
  notifications,
  parcelRequests,
  parcels,
  profiles,
  reports,
  statusEvents,
  users,
} from "../drizzle/schema";

// ── helpers ─────────────────────────────────────────────────────────────────

export function newOtp(): string {
  // 6 digits, cryptographically random, never derived from the parcel id.
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(n).padStart(6, "0");
}

export type ProfileRow = typeof profiles.$inferSelect;

// ── profiles ────────────────────────────────────────────────────────────────

export async function getProfile(userId: string): Promise<ProfileRow | null> {
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return row ?? null;
}

/** Create the profile row for a freshly registered user (idempotent). */
export async function ensureProfile(input: {
  userId: string;
  fullName: string;
  phone?: string | null;
  city?: string | null;
}): Promise<ProfileRow> {
  const existing = await getProfile(input.userId);
  if (existing) return existing;
  const [row] = await db
    .insert(profiles)
    .values({
      userId: input.userId,
      fullName: input.fullName,
      phone: input.phone ?? null,
      city: input.city ?? null,
    })
    .onConflictDoNothing({ target: profiles.userId })
    .returning();
  if (row) return row;
  const again = await getProfile(input.userId);
  if (!again) throw new Error("could not create profile");
  return again;
}

export async function updateProfile(
  userId: string,
  patch: {
    fullName?: string;
    phone?: string | null;
    city?: string | null;
    bio?: string | null;
    photoUrl?: string | null;
  },
): Promise<ProfileRow> {
  const [row] = await db
    .update(profiles)
    .set({ ...patch })
    .where(eq(profiles.userId, userId))
    .returning();
  if (!row) throw new Error("profile not found");
  return row;
}

/** Public identity of another user — never their email or phone. */
export async function publicProfile(userId: string) {
  const [row] = await db
    .select({
      userId: profiles.userId,
      fullName: profiles.fullName,
      city: profiles.city,
      bio: profiles.bio,
      photoUrl: profiles.photoUrl,
      verified: profiles.verified,
      blocked: profiles.blocked,
      createdAt: profiles.createdAt,
    })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);
  return row ?? null;
}

/** Contact details — only ever returned to the two parties on an accepted parcel. */
export async function contactFor(userId: string) {
  const [row] = await db
    .select({
      userId: profiles.userId,
      fullName: profiles.fullName,
      phone: profiles.phone,
      city: profiles.city,
      photoUrl: profiles.photoUrl,
      verified: profiles.verified,
    })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);
  return row ?? null;
}

export async function profileStats(userId: string) {
  const [sent] = await db
    .select({ n: count() })
    .from(parcels)
    .where(eq(parcels.senderId, userId));
  const [carried] = await db
    .select({ n: count() })
    .from(parcels)
    .where(and(eq(parcels.travellerId, userId), eq(parcels.status, "delivered")));
  const [trips] = await db
    .select({ n: count() })
    .from(journeys)
    .where(eq(journeys.travellerId, userId));
  const [delivered] = await db
    .select({ n: count() })
    .from(parcels)
    .where(and(eq(parcels.senderId, userId), eq(parcels.status, "delivered")));
  return {
    parcelsSent: sent?.n ?? 0,
    parcelsDelivered: delivered?.n ?? 0,
    parcelsCarried: carried?.n ?? 0,
    journeysPublished: trips?.n ?? 0,
  };
}

// ── locations ───────────────────────────────────────────────────────────────

export async function searchLocations(q: string, limit = 8) {
  const term = q.trim();
  if (!term) return [];
  const like = `%${term}%`;
  return db
    .select()
    .from(locations)
    .where(
      or(
        ilike(locations.name, like),
        ilike(locations.district, like),
        ilike(locations.state, like),
        eq(locations.pin, term),
      ),
    )
    .orderBy(
      // exact name first, then prefix, then the rest
      sql`case when lower(${locations.name}) = lower(${term}) then 0
               when lower(${locations.name}) like lower(${term + "%"}) then 1
               else 2 end`,
      asc(locations.name),
    )
    .limit(limit);
}

export async function locationCount() {
  const [row] = await db.select({ n: count() }).from(locations);
  return row?.n ?? 0;
}

// ── journeys ────────────────────────────────────────────────────────────────

export type JourneyInput = {
  fromName: string;
  fromPin?: string | null;
  toName: string;
  toPin?: string | null;
  journeyDate: string;
  departureTime?: string | null;
  capacityKg: number;
  charges: number;
  vehicle?: string | null;
  notes?: string | null;
};

export async function createJourney(travellerId: string, input: JourneyInput) {
  const [row] = await db
    .insert(journeys)
    .values({ travellerId, ...input })
    .returning();
  return row;
}

export async function listMyJourneys(travellerId: string) {
  return db
    .select()
    .from(journeys)
    .where(eq(journeys.travellerId, travellerId))
    .orderBy(desc(journeys.createdAt));
}

export async function getJourney(id: string) {
  const [row] = await db.select().from(journeys).where(eq(journeys.id, id)).limit(1);
  return row ?? null;
}

/** Route matching: from/to are substring matches, date is optional. */
export async function searchJourneys(input: {
  from?: string;
  to?: string;
  date?: string;
  limit?: number;
}) {
  const conds = [eq(journeys.status, "active")];
  if (input.from?.trim()) conds.push(ilike(journeys.fromName, `%${input.from.trim()}%`));
  if (input.to?.trim()) conds.push(ilike(journeys.toName, `%${input.to.trim()}%`));
  if (input.date) conds.push(gte(journeys.journeyDate, input.date));
  return db
    .select()
    .from(journeys)
    .where(and(...conds))
    .orderBy(asc(journeys.journeyDate), asc(journeys.createdAt))
    .limit(input.limit ?? 40);
}

export async function setJourneyStatus(
  id: string,
  travellerId: string,
  status: "active" | "full" | "completed" | "cancelled",
) {
  const [row] = await db
    .update(journeys)
    .set({ status })
    .where(and(eq(journeys.id, id), eq(journeys.travellerId, travellerId)))
    .returning();
  return row ?? null;
}

// ── parcels ─────────────────────────────────────────────────────────────────

export type ParcelInput = {
  pickupName: string;
  pickupPin?: string | null;
  dropName: string;
  dropPin?: string | null;
  category: string;
  description?: string | null;
  senderNote?: string | null;
  weightKg: number;
  dimensions?: string | null;
  pickupDate?: string | null;
  deliveryDate?: string | null;
  budget: number;
  photoUrls: string[];
};

export async function createParcel(senderId: string, input: ParcelInput) {
  const [row] = await db
    .insert(parcels)
    .values({
      senderId,
      ...input,
      pickupOtp: newOtp(),
      deliveryOtp: newOtp(),
    })
    .returning();
  await db.insert(statusEvents).values({
    parcelId: row.id,
    status: "pending",
    actorId: senderId,
    note: "Parcel posted",
  });
  return row;
}

export async function listMyParcels(senderId: string) {
  return db
    .select()
    .from(parcels)
    .where(eq(parcels.senderId, senderId))
    .orderBy(desc(parcels.createdAt));
}

export async function listParcelsAsTraveller(travellerId: string) {
  return db
    .select()
    .from(parcels)
    .where(eq(parcels.travellerId, travellerId))
    .orderBy(desc(parcels.createdAt));
}

export async function getParcel(id: string) {
  const [row] = await db.select().from(parcels).where(eq(parcels.id, id)).limit(1);
  return row ?? null;
}

export async function parcelEvents(parcelId: string) {
  return db
    .select()
    .from(statusEvents)
    .where(eq(statusEvents.parcelId, parcelId))
    .orderBy(asc(statusEvents.createdAt));
}

export async function setParcelStatus(
  id: string,
  patch: {
    status: string;
    travellerId?: string | null;
    journeyId?: string | null;
    pickedUpAt?: Date | null;
    deliveredAt?: Date | null;
  },
  actorId: string,
  note: string,
) {
  const [row] = await db.update(parcels).set(patch).where(eq(parcels.id, id)).returning();
  if (row) {
    await db.insert(statusEvents).values({ parcelId: id, status: patch.status, actorId, note });
  }
  return row ?? null;
}

/** Guarded transition: only the assigned traveller may move a parcel forward. */
export async function advanceParcel(input: {
  parcelId: string;
  travellerId: string;
  next: "picked_up" | "in_transit" | "delivered";
  otp?: string;
}) {
  const parcel = await getParcel(input.parcelId);
  if (!parcel) return { error: "not_found" as const };
  if (parcel.travellerId !== input.travellerId) return { error: "forbidden" as const };

  if (input.next === "picked_up") {
    if (parcel.status !== "accepted") return { error: "bad_state" as const };
    if ((input.otp ?? "").trim() !== parcel.pickupOtp) return { error: "bad_otp" as const };
    const row = await setParcelStatus(
      parcel.id,
      { status: "picked_up", pickedUpAt: new Date() },
      input.travellerId,
      "Picked up — pickup OTP verified",
    );
    return { parcel: row };
  }
  if (input.next === "in_transit") {
    if (parcel.status !== "picked_up") return { error: "bad_state" as const };
    const row = await setParcelStatus(
      parcel.id,
      { status: "in_transit" },
      input.travellerId,
      "In transit",
    );
    return { parcel: row };
  }
  // delivered
  if (parcel.status !== "in_transit" && parcel.status !== "picked_up")
    return { error: "bad_state" as const };
  if ((input.otp ?? "").trim() !== parcel.deliveryOtp) return { error: "bad_otp" as const };
  const row = await setParcelStatus(
    parcel.id,
    { status: "delivered", deliveredAt: new Date() },
    input.travellerId,
    "Delivered — delivery OTP verified",
  );
  return { parcel: row };
}

export async function cancelParcel(parcelId: string, senderId: string) {
  const parcel = await getParcel(parcelId);
  if (!parcel) return { error: "not_found" as const };
  if (parcel.senderId !== senderId) return { error: "forbidden" as const };
  if (parcel.status !== "pending" && parcel.status !== "accepted")
    return { error: "bad_state" as const };
  const row = await setParcelStatus(
    parcel.id,
    { status: "cancelled" },
    senderId,
    "Cancelled by sender",
  );
  return { parcel: row };
}

// ── parcel requests ─────────────────────────────────────────────────────────

export async function createRequest(input: {
  parcelId: string;
  journeyId: string;
  travellerId: string;
  senderId: string;
}) {
  const [row] = await db
    .insert(parcelRequests)
    .values(input)
    .onConflictDoNothing({ target: [parcelRequests.parcelId, parcelRequests.journeyId] })
    .returning();
  return row ?? null;
}

export async function getRequest(id: string) {
  const [row] = await db.select().from(parcelRequests).where(eq(parcelRequests.id, id)).limit(1);
  return row ?? null;
}

export async function requestsForParcel(parcelId: string) {
  return db
    .select()
    .from(parcelRequests)
    .where(eq(parcelRequests.parcelId, parcelId))
    .orderBy(desc(parcelRequests.createdAt));
}

export async function requestsForJourney(journeyId: string) {
  return db
    .select()
    .from(parcelRequests)
    .where(eq(parcelRequests.journeyId, journeyId))
    .orderBy(desc(parcelRequests.createdAt));
}

export async function requestsForTraveller(travellerId: string) {
  return db
    .select()
    .from(parcelRequests)
    .where(eq(parcelRequests.travellerId, travellerId))
    .orderBy(desc(parcelRequests.createdAt));
}

export async function requestsForSender(senderId: string) {
  return db
    .select()
    .from(parcelRequests)
    .where(eq(parcelRequests.senderId, senderId))
    .orderBy(desc(parcelRequests.createdAt));
}

export async function setRequestStatus(
  id: string,
  status: "accepted" | "rejected" | "withdrawn",
) {
  const [row] = await db
    .update(parcelRequests)
    .set({ status })
    .where(eq(parcelRequests.id, id))
    .returning();
  return row ?? null;
}

/** Accept a request: assign the parcel, reject the competing bids, mark journey full. */
export async function acceptRequest(requestId: string, travellerId: string) {
  const req = await getRequest(requestId);
  if (!req) return { error: "not_found" as const };
  if (req.travellerId !== travellerId) return { error: "forbidden" as const };
  if (req.status !== "pending") return { error: "bad_state" as const };

  const parcel = await getParcel(req.parcelId);
  if (!parcel) return { error: "not_found" as const };
  if (parcel.status !== "pending") return { error: "parcel_taken" as const };

  const updated = await setParcelStatus(
    parcel.id,
    { status: "accepted", travellerId, journeyId: req.journeyId },
    travellerId,
    "Request accepted — traveller assigned",
  );
  if (!updated) return { error: "not_found" as const };

  await db
    .update(parcelRequests)
    .set({ status: "accepted" })
    .where(eq(parcelRequests.id, requestId));

  // Every other pending bid on this parcel loses.
  await db
    .update(parcelRequests)
    .set({ status: "rejected" })
    .where(
      and(
        eq(parcelRequests.parcelId, parcel.id),
        eq(parcelRequests.status, "pending"),
        ne(parcelRequests.id, requestId),
      ),
    );

  await db
    .update(journeys)
    .set({ status: "full" })
    .where(eq(journeys.id, req.journeyId));

  await notify(parcel.senderId, {
    title: "Your parcel was accepted",
    body: "A traveller accepted your parcel. Contact details and the pickup OTP are now available.",
    link: `/parcel/${parcel.id}`,
  });

  return { parcel: updated };
}

export async function rejectRequest(requestId: string, travellerId: string) {
  const req = await getRequest(requestId);
  if (!req) return { error: "not_found" as const };
  if (req.travellerId !== travellerId) return { error: "forbidden" as const };
  if (req.status !== "pending") return { error: "bad_state" as const };
  const row = await setRequestStatus(requestId, "rejected");
  await notify(req.senderId, {
    title: "Request declined",
    body: "A traveller declined your request. You can send it to another traveller.",
    link: `/parcel/${req.parcelId}`,
  });
  return { request: row };
}

export async function withdrawRequest(requestId: string, senderId: string) {
  const req = await getRequest(requestId);
  if (!req) return { error: "not_found" as const };
  if (req.senderId !== senderId) return { error: "forbidden" as const };
  if (req.status !== "pending") return { error: "bad_state" as const };
  const row = await setRequestStatus(requestId, "withdrawn");
  return { request: row };
}

// ── messages ────────────────────────────────────────────────────────────────

export async function listMessages(parcelId: string) {
  return db
    .select()
    .from(messages)
    .where(eq(messages.parcelId, parcelId))
    .orderBy(asc(messages.createdAt));
}

export async function addMessage(parcelId: string, senderId: string, body: string) {
  const [row] = await db.insert(messages).values({ parcelId, senderId, body }).returning();
  return row;
}

// ── notifications ───────────────────────────────────────────────────────────

export async function notify(
  userId: string,
  input: { title: string; body?: string; link?: string },
) {
  await db.insert(notifications).values({
    userId,
    title: input.title,
    body: input.body ?? null,
    link: input.link ?? null,
  });
}

export async function listNotifications(userId: string) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(50);
}

export async function markNotificationsRead(userId: string) {
  await db
    .update(notifications)
    .set({ read: true })
    .where(and(eq(notifications.userId, userId), eq(notifications.read, false)));
  return { ok: true };
}

// ── reports ─────────────────────────────────────────────────────────────────

export async function createReport(input: {
  reporterId: string;
  targetUserId: string;
  parcelId?: string | null;
  reason: string;
  details?: string | null;
}) {
  const [row] = await db.insert(reports).values(input).returning();
  return row;
}

// ── home stats (public) ─────────────────────────────────────────────────────

export async function homeStats() {
  const [p] = await db.select({ n: count() }).from(parcels);
  const [j] = await db.select({ n: count() }).from(journeys);
  const [u] = await db.select({ n: count() }).from(profiles);
  const [d] = await db
    .select({ n: count() })
    .from(parcels)
    .where(eq(parcels.status, "delivered"));
  const [l] = await db.select({ n: count() }).from(locations);
  return {
    parcels: p?.n ?? 0,
    journeys: j?.n ?? 0,
    members: u?.n ?? 0,
    delivered: d?.n ?? 0,
    locations: l?.n ?? 0,
  };
}

// ── admin ───────────────────────────────────────────────────────────────────

export async function adminStats() {
  const [u] = await db.select({ n: count() }).from(profiles);
  const [j] = await db.select({ n: count() }).from(journeys);
  const [p] = await db.select({ n: count() }).from(parcels);
  const [d] = await db
    .select({ n: count() })
    .from(parcels)
    .where(eq(parcels.status, "delivered"));
  const [open] = await db
    .select({ n: count() })
    .from(reports)
    .where(eq(reports.status, "open"));
  const [blocked] = await db
    .select({ n: count() })
    .from(profiles)
    .where(eq(profiles.blocked, true));
  const [verified] = await db
    .select({ n: count() })
    .from(profiles)
    .where(eq(profiles.verified, true));
  const [active] = await db
    .select({ n: count() })
    .from(journeys)
    .where(eq(journeys.status, "active"));
  return {
    users: u?.n ?? 0,
    journeys: j?.n ?? 0,
    activeJourneys: active?.n ?? 0,
    parcels: p?.n ?? 0,
    delivered: d?.n ?? 0,
    openReports: open?.n ?? 0,
    blockedUsers: blocked?.n ?? 0,
    verifiedUsers: verified?.n ?? 0,
  };
}

export async function adminListUsers(limit = 100) {
  return db
    .select({
      userId: profiles.userId,
      fullName: profiles.fullName,
      email: users.email,
      phone: profiles.phone,
      city: profiles.city,
      role: profiles.role,
      verified: profiles.verified,
      blocked: profiles.blocked,
      createdAt: profiles.createdAt,
    })
    .from(profiles)
    .innerJoin(users, eq(users.id, profiles.userId))
    .orderBy(desc(profiles.createdAt))
    .limit(limit);
}

export async function adminListJourneys(limit = 100) {
  return db
    .select({
      id: journeys.id,
      fromName: journeys.fromName,
      toName: journeys.toName,
      journeyDate: journeys.journeyDate,
      status: journeys.status,
      charges: journeys.charges,
      travellerId: journeys.travellerId,
      travellerName: profiles.fullName,
      createdAt: journeys.createdAt,
    })
    .from(journeys)
    .leftJoin(profiles, eq(profiles.userId, journeys.travellerId))
    .orderBy(desc(journeys.createdAt))
    .limit(limit);
}

export async function adminListParcels(limit = 100) {
  return db
    .select({
      id: parcels.id,
      pickupName: parcels.pickupName,
      dropName: parcels.dropName,
      category: parcels.category,
      description: parcels.description,
      senderNote: parcels.senderNote,
      weightKg: parcels.weightKg,
      status: parcels.status,
      budget: parcels.budget,
      senderId: parcels.senderId,
      senderName: profiles.fullName,
      createdAt: parcels.createdAt,
    })
    .from(parcels)
    .leftJoin(profiles, eq(profiles.userId, parcels.senderId))
    .orderBy(desc(parcels.createdAt))
    .limit(limit);
}

export async function adminListReports(limit = 100) {
  return db
    .select({
      id: reports.id,
      reason: reports.reason,
      details: reports.details,
      status: reports.status,
      parcelId: reports.parcelId,
      targetUserId: reports.targetUserId,
      reporterId: reports.reporterId,
      createdAt: reports.createdAt,
    })
    .from(reports)
    .orderBy(desc(reports.createdAt))
    .limit(limit);
}

export async function adminSetProfileFlag(
  userId: string,
  patch: { verified?: boolean; blocked?: boolean; role?: "user" | "admin" },
) {
  const [row] = await db
    .update(profiles)
    .set(patch)
    .where(eq(profiles.userId, userId))
    .returning();
  if (patch.role) {
    await db.update(users).set({ role: patch.role }).where(eq(users.id, userId));
  }
  return row ?? null;
}

export async function adminSetReportStatus(
  id: string,
  status: "open" | "resolved" | "dismissed",
) {
  const [row] = await db.update(reports).set({ status }).where(eq(reports.id, id)).returning();
  return row ?? null;
}

/** Promote the ADMIN_EMAIL account to admin, if that secret is configured. */
export async function syncAdminEmail(email: string | null) {
  if (!email) return;
  const [u] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  if (!u) return;
  await db.update(users).set({ role: "admin" }).where(eq(users.id, u.id));
  await db.update(profiles).set({ role: "admin" }).where(eq(profiles.userId, u.id));
}

/** Hydrate a list of ids into a userId → profile map (for list rendering). */
export async function profilesByIds(ids: string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map<string, { fullName: string; verified: boolean; photoUrl: string | null }>();
  const rows = await db
    .select({
      userId: profiles.userId,
      fullName: profiles.fullName,
      verified: profiles.verified,
      photoUrl: profiles.photoUrl,
    })
    .from(profiles)
    .where(inArray(profiles.userId, unique));
  return new Map(rows.map((r) => [r.userId, r]));
}
