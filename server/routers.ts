// ── AGENT-OWNED: tRPC API surface ────────────────────────────────────────────
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "./_core/trpc";
import { authProvider, registerLocalUser, AuthError, EmailTakenError } from "./_core/auth";
import {
  storageCommit,
  storageDeleteOwned,
  storageListByOwner,
  storagePutUrl,
  StorageError,
} from "./_core/storage";
import { env } from "./_core/env";
import * as q from "./db";

/**
 * Handover OTPs must never ride along on a parcel row that leaves the server.
 * The sender reads them from `parcels.get`'s dedicated `otps` field; every other
 * surface (a traveller's incoming request, a journey's request list, the
 * traveller's own parcel list) gets the row with both codes stripped, so a
 * traveller cannot mark a parcel picked up or delivered without being told the
 * code by the sender.
 */
function redactParcel<T extends Record<string, unknown> | null>(p: T): T {
  if (!p) return p;
  const { pickupOtp: _pickupOtp, deliveryOtp: _deliveryOtp, ...rest } = p as Record<string, unknown>;
  return rest as T;
}

// ── auth ────────────────────────────────────────────────────────────────────

const authRouter = router({
  me: publicProcedure.query(({ ctx }) => ctx.user),

  signup: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(8),
        name: z.string().min(1).optional(),
        phone: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const displayName = input.name?.trim() || input.email.split("@")[0];
      try {
        const user = await registerLocalUser(input.email, input.password, displayName);
        await q.ensureProfile({
          userId: user.id,
          fullName: displayName,
          phone: input.phone ?? null,
        });
        await authProvider().login(ctx.c, input.email, input.password);
        return user;
      } catch (e: unknown) {
        if (e instanceof EmailTakenError)
          throw new TRPCError({ code: "CONFLICT", message: e.message });
        throw e;
      }
    }),

  login: publicProcedure
    .input(z.object({ email: z.string().email(), password: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const user = await authProvider().login(ctx.c, input.email, input.password);
        // Backfill a profile for accounts created before profiles existed.
        await q.ensureProfile({
          userId: user.id,
          fullName: user.name ?? user.email.split("@")[0],
        });
        return user;
      } catch (e) {
        if (e instanceof AuthError)
          throw new TRPCError({ code: "UNAUTHORIZED", message: e.message });
        throw e;
      }
    }),

  logout: publicProcedure.mutation(async ({ ctx }) => {
    await authProvider().logout(ctx.c);
    return { ok: true };
  }),
});

// ── profiles ────────────────────────────────────────────────────────────────

const profileRouter = router({
  me: protectedProcedure.query(async ({ ctx }) => {
    const profile = await q.getProfile(ctx.user.id);
    const stats = await q.profileStats(ctx.user.id);
    return { profile, stats, user: ctx.user };
  }),

  update: protectedProcedure
    .input(
      z.object({
        fullName: z.string().min(1).max(80),
        phone: z.string().max(20).optional().nullable(),
        city: z.string().max(80).optional().nullable(),
        bio: z.string().max(500).optional().nullable(),
        photoUrl: z.string().max(500).optional().nullable(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await q.ensureProfile({ userId: ctx.user.id, fullName: input.fullName });
      return q.updateProfile(ctx.user.id, input);
    }),

  public: protectedProcedure
    .input(z.object({ userId: z.string().uuid() }))
    .query(({ input }) => q.publicProfile(input.userId)),
});

// ── locations ───────────────────────────────────────────────────────────────

const locationsRouter = router({
  search: publicProcedure
    .input(z.object({ q: z.string().max(80), limit: z.number().int().min(1).max(20).optional() }))
    .query(async ({ input }) => {
      const local = await q.searchLocations(input.q, input.limit ?? 8);
      // Optional upgrade: live Google Places results when the owner has added a key.
      let google: { name: string; district: string | null; state: string; pin: string | null; type: string }[] = [];
      let googleEnabled = false;
      try {
        const key = env.secret("GOOGLE_MAPS_API_KEY");
        googleEnabled = true;
        if (input.q.trim().length >= 2) {
          const url =
            "https://maps.googleapis.com/maps/api/place/autocomplete/json" +
            `?input=${encodeURIComponent(input.q)}&components=country:in&key=${encodeURIComponent(key)}`;
          const res = await fetch(url);
          if (res.ok) {
            const body = (await res.json()) as {
              predictions?: { structured_formatting?: { main_text?: string }; description?: string }[];
            };
            google = (body.predictions ?? []).slice(0, 5).map((p) => ({
              name: p.structured_formatting?.main_text ?? p.description ?? "",
              district: null,
              state: "India",
              pin: null,
              type: "google",
            }));
          }
        }
      } catch {
        // No key configured (or the call failed) — the built-in India dataset is
        // the real, working search either way.
        googleEnabled = false;
      }
      return { local, google, googleEnabled };
    }),

  count: publicProcedure.query(() => q.locationCount()),
});

// ── journeys ────────────────────────────────────────────────────────────────

const journeyInput = z.object({
  fromName: z.string().min(2).max(120),
  fromPin: z.string().max(10).optional().nullable(),
  toName: z.string().min(2).max(120),
  toPin: z.string().max(10).optional().nullable(),
  journeyDate: z.string().min(8),
  departureTime: z.string().max(20).optional().nullable(),
  capacityKg: z.number().min(0.1).max(500),
  charges: z.number().min(0).max(1_000_000),
  vehicle: z.string().max(60).optional().nullable(),
  notes: z.string().max(600).optional().nullable(),
});

const journeysRouter = router({
  create: protectedProcedure.input(journeyInput).mutation(async ({ ctx, input }) => {
    const profile = await q.getProfile(ctx.user.id);
    if (profile?.blocked)
      throw new TRPCError({ code: "FORBIDDEN", message: "Your account is blocked from posting." });
    return q.createJourney(ctx.user.id, input);
  }),

  mine: protectedProcedure.query(({ ctx }) => q.listMyJourneys(ctx.user.id)),

  search: protectedProcedure
    .input(
      z.object({
        from: z.string().max(120).optional(),
        to: z.string().max(120).optional(),
        date: z.string().max(20).optional(),
      }),
    )
    .query(async ({ input }) => {
      const rows = await q.searchJourneys(input);
      const people = await q.profilesByIds(rows.map((r) => r.travellerId));
      return rows.map((r) => ({ ...r, traveller: people.get(r.travellerId) ?? null }));
    }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const journey = await q.getJourney(input.id);
      if (!journey) throw new TRPCError({ code: "NOT_FOUND", message: "Journey not found." });
      const traveller = await q.publicProfile(journey.travellerId);
      const isOwner = journey.travellerId === ctx.user.id;
      const requests = isOwner ? await q.requestsForJourney(journey.id) : [];
      const parcelIds = requests.map((r) => r.parcelId);
      const parcelRows = parcelIds.length
        ? await Promise.all(parcelIds.map((id) => q.getParcel(id)))
        : [];
      const senders = await q.profilesByIds(parcelRows.map((p) => p?.senderId ?? ""));
      return {
        journey,
        traveller,
        isOwner,
        requests: requests.map((r) => {
          const parcel = parcelRows.find((p) => p?.id === r.parcelId) ?? null;
          return {
            ...r,
            parcel: redactParcel(parcel),
            sender: parcel ? senders.get(parcel.senderId) ?? null : null,
          };
        }),
      };
    }),

  setStatus: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        status: z.enum(["active", "full", "completed", "cancelled"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const row = await q.setJourneyStatus(input.id, ctx.user.id, input.status);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Journey not found." });
      return row;
    }),
});

// ── parcels ─────────────────────────────────────────────────────────────────

const parcelInput = z.object({
  pickupName: z.string().min(2).max(120),
  pickupPin: z.string().max(10).optional().nullable(),
  dropName: z.string().min(2).max(120),
  dropPin: z.string().max(10).optional().nullable(),
  category: z.string().min(1).max(60),
  description: z.string().max(800).optional().nullable(),
  senderNote: z.string().max(500).optional().nullable(),
  weightKg: z.number().min(0.1).max(200),
  dimensions: z.string().max(60).optional().nullable(),
  pickupDate: z.string().max(20).optional().nullable(),
  deliveryDate: z.string().max(20).optional().nullable(),
  budget: z.number().min(0).max(1_000_000),
  photoUrls: z.array(z.string().max(500)).max(6).default([]),
});

const parcelsRouter = router({
  create: protectedProcedure.input(parcelInput).mutation(async ({ ctx, input }) => {
    const profile = await q.getProfile(ctx.user.id);
    if (profile?.blocked)
      throw new TRPCError({ code: "FORBIDDEN", message: "Your account is blocked from posting." });
    return q.createParcel(ctx.user.id, input);
  }),

  mine: protectedProcedure.query(({ ctx }) => q.listMyParcels(ctx.user.id)),

  asTraveller: protectedProcedure.query(async ({ ctx }) =>
    (await q.listParcelsAsTraveller(ctx.user.id)).map((p) => redactParcel(p)),
  ),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const parcel = await q.getParcel(input.id);
      if (!parcel) throw new TRPCError({ code: "NOT_FOUND", message: "Parcel not found." });
      const isSender = parcel.senderId === ctx.user.id;
      const isTraveller = parcel.travellerId === ctx.user.id;
      const requests = await q.requestsForParcel(parcel.id);
      // A traveller who has a request on this parcel may read it before the
      // sender's decision — that is how they judge whether to accept. They are
      // not a party yet, so contact details and OTPs stay withheld below.
      const hasRequest = requests.some((r) => r.travellerId === ctx.user.id);
      if (!isSender && !isTraveller && !hasRequest)
        throw new TRPCError({ code: "FORBIDDEN", message: "You are not a party to this parcel." });

      const events = await q.parcelEvents(parcel.id);
      const journey = parcel.journeyId ? await q.getJourney(parcel.journeyId) : null;
      const counterpartId = isSender ? parcel.travellerId : parcel.senderId;
      // Contact details are released only once a traveller is assigned.
      const contact =
        parcel.travellerId && counterpartId ? await q.contactFor(counterpartId) : null;
      const senderProfile = await q.publicProfile(parcel.senderId);
      const travellerProfile = parcel.travellerId
        ? await q.publicProfile(parcel.travellerId)
        : null;

      return {
        parcel: redactParcel(parcel),
        events,
        requests,
        journey,
        isSender,
        isTraveller,
        hasRequest,
        contact,
        senderProfile,
        travellerProfile,
        // OTPs are shown to the sender only — the traveller must be told them.
        otps: isSender ? { pickup: parcel.pickupOtp, delivery: parcel.deliveryOtp } : null,
      };
    }),

  advance: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        next: z.enum(["picked_up", "in_transit", "delivered"]),
        otp: z.string().max(10).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const res = await q.advanceParcel({
        parcelId: input.id,
        travellerId: ctx.user.id,
        next: input.next,
        otp: input.otp,
      });
      if ("error" in res) {
        const map: Record<string, { code: "NOT_FOUND" | "FORBIDDEN" | "BAD_REQUEST"; message: string }> = {
          not_found: { code: "NOT_FOUND", message: "Parcel not found." },
          forbidden: { code: "FORBIDDEN", message: "Only the assigned traveller can do that." },
          bad_state: { code: "BAD_REQUEST", message: "That step is not available at this status." },
          bad_otp: { code: "BAD_REQUEST", message: "That OTP is not correct." },
        };
        throw new TRPCError(map[String(res.error)] ?? map.bad_state);
      }
      const parcel = res.parcel!;
      const other = parcel.senderId === ctx.user.id ? parcel.travellerId : parcel.senderId;
      if (other) {
        await q.notify(other, {
          title:
            input.next === "delivered"
              ? "Parcel delivered"
              : input.next === "picked_up"
                ? "Parcel picked up"
                : "Parcel in transit",
          body: `${parcel.pickupName} → ${parcel.dropName}`,
          link: `/parcel/${parcel.id}`,
        });
      }
      return parcel;
    }),

  cancel: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const res = await q.cancelParcel(input.id, ctx.user.id);
      if ("error" in res) {
        const map: Record<string, { code: "NOT_FOUND" | "FORBIDDEN" | "BAD_REQUEST"; message: string }> = {
          not_found: { code: "NOT_FOUND", message: "Parcel not found." },
          forbidden: { code: "FORBIDDEN", message: "Only the sender can cancel." },
          bad_state: { code: "BAD_REQUEST", message: "This parcel can no longer be cancelled." },
        };
        throw new TRPCError(map[String(res.error)] ?? map.bad_state);
      }
      return res.parcel!;
    }),
});

// ── requests ────────────────────────────────────────────────────────────────

const requestsRouter = router({
  /** A traveller offers to carry a parcel on one of their journeys. */
  create: protectedProcedure
    .input(z.object({ parcelId: z.string().uuid(), journeyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const parcel = await q.getParcel(input.parcelId);
      if (!parcel) throw new TRPCError({ code: "NOT_FOUND", message: "Parcel not found." });
      if (parcel.senderId === ctx.user.id)
        throw new TRPCError({ code: "BAD_REQUEST", message: "You cannot carry your own parcel." });
      if (parcel.status !== "pending")
        throw new TRPCError({ code: "BAD_REQUEST", message: "This parcel already has a traveller." });
      const journey = await q.getJourney(input.journeyId);
      if (!journey) throw new TRPCError({ code: "NOT_FOUND", message: "Journey not found." });
      if (journey.travellerId !== ctx.user.id)
        throw new TRPCError({ code: "FORBIDDEN", message: "That is not your journey." });
      if (journey.status !== "active")
        throw new TRPCError({ code: "BAD_REQUEST", message: "That journey is not accepting parcels." });

      const row = await q.createRequest({
        parcelId: parcel.id,
        journeyId: journey.id,
        travellerId: ctx.user.id,
        senderId: parcel.senderId,
      });
      if (!row)
        throw new TRPCError({ code: "CONFLICT", message: "You already offered on this parcel." });
      await q.notify(parcel.senderId, {
        title: "New offer on your parcel",
        body: `A traveller offered to carry it ${journey.fromName} → ${journey.toName}.`,
        link: `/parcel/${parcel.id}`,
      });
      return row;
    }),

  /** A sender asks a specific traveller (from /find) to carry their parcel. */
  invite: protectedProcedure
    .input(z.object({ parcelId: z.string().uuid(), journeyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const parcel = await q.getParcel(input.parcelId);
      if (!parcel) throw new TRPCError({ code: "NOT_FOUND", message: "Parcel not found." });
      if (parcel.senderId !== ctx.user.id)
        throw new TRPCError({ code: "FORBIDDEN", message: "That is not your parcel." });
      if (parcel.status !== "pending")
        throw new TRPCError({ code: "BAD_REQUEST", message: "This parcel already has a traveller." });
      const journey = await q.getJourney(input.journeyId);
      if (!journey) throw new TRPCError({ code: "NOT_FOUND", message: "Journey not found." });
      if (journey.status !== "active")
        throw new TRPCError({ code: "BAD_REQUEST", message: "That journey is not accepting parcels." });

      const row = await q.createRequest({
        parcelId: parcel.id,
        journeyId: journey.id,
        travellerId: journey.travellerId,
        senderId: ctx.user.id,
      });
      if (!row)
        throw new TRPCError({ code: "CONFLICT", message: "You already sent this request." });
      await q.notify(journey.travellerId, {
        title: "New parcel request",
        body: `${parcel.pickupName} → ${parcel.dropName} on your ${journey.fromName} → ${journey.toName} trip.`,
        link: `/journey/${journey.id}`,
      });
      return row;
    }),

  accept: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const res = await q.acceptRequest(input.id, ctx.user.id);
      if ("error" in res) {
        const map: Record<string, { code: "NOT_FOUND" | "FORBIDDEN" | "BAD_REQUEST" | "CONFLICT"; message: string }> = {
          not_found: { code: "NOT_FOUND", message: "Request not found." },
          forbidden: { code: "FORBIDDEN", message: "Only the traveller can accept." },
          bad_state: { code: "BAD_REQUEST", message: "This request is no longer pending." },
          parcel_taken: { code: "CONFLICT", message: "This parcel already has a traveller." },
        };
        throw new TRPCError(map[String(res.error)] ?? map.bad_state);
      }
      return res.parcel!;
    }),

  reject: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const res = await q.rejectRequest(input.id, ctx.user.id);
      if ("error" in res) {
        const map: Record<string, { code: "NOT_FOUND" | "FORBIDDEN" | "BAD_REQUEST"; message: string }> = {
          not_found: { code: "NOT_FOUND", message: "Request not found." },
          forbidden: { code: "FORBIDDEN", message: "Only the traveller can decline." },
          bad_state: { code: "BAD_REQUEST", message: "This request is no longer pending." },
        };
        throw new TRPCError(map[String(res.error)] ?? map.bad_state);
      }
      return res.request!;
    }),

  withdraw: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const res = await q.withdrawRequest(input.id, ctx.user.id);
      if ("error" in res) {
        const map: Record<string, { code: "NOT_FOUND" | "FORBIDDEN" | "BAD_REQUEST"; message: string }> = {
          not_found: { code: "NOT_FOUND", message: "Request not found." },
          forbidden: { code: "FORBIDDEN", message: "Only the sender can withdraw." },
          bad_state: { code: "BAD_REQUEST", message: "This request is no longer pending." },
        };
        throw new TRPCError(map[String(res.error)] ?? map.bad_state);
      }
      return res.request!;
    }),

  mine: protectedProcedure.query(async ({ ctx }) => {
    const [asTraveller, asSender] = await Promise.all([
      q.requestsForTraveller(ctx.user.id),
      q.requestsForSender(ctx.user.id),
    ]);
    const parcelIds = [...new Set([...asTraveller, ...asSender].map((r) => r.parcelId))];
    const parcelRows = await Promise.all(parcelIds.map((id) => q.getParcel(id)));
    const journeyIds = [...new Set([...asTraveller, ...asSender].map((r) => r.journeyId))];
    const journeyRows = await Promise.all(journeyIds.map((id) => q.getJourney(id)));
    const people = await q.profilesByIds([
      ...parcelRows.map((p) => p?.senderId ?? ""),
      ...journeyRows.map((j) => j?.travellerId ?? ""),
    ]);
    const decorate = (r: (typeof asTraveller)[number]) => {
      const parcel = parcelRows.find((p) => p?.id === r.parcelId) ?? null;
      const journey = journeyRows.find((j) => j?.id === r.journeyId) ?? null;
      return {
        ...r,
        parcel: redactParcel(parcel),
        journey,
        sender: parcel ? people.get(parcel.senderId) ?? null : null,
        traveller: journey ? people.get(journey.travellerId) ?? null : null,
      };
    };
    return { asTraveller: asTraveller.map(decorate), asSender: asSender.map(decorate) };
  }),
});

// ── messages ────────────────────────────────────────────────────────────────

const messagesRouter = router({
  list: protectedProcedure
    .input(z.object({ parcelId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const parcel = await q.getParcel(input.parcelId);
      if (!parcel) throw new TRPCError({ code: "NOT_FOUND", message: "Parcel not found." });
      if (parcel.senderId !== ctx.user.id && parcel.travellerId !== ctx.user.id)
        throw new TRPCError({ code: "FORBIDDEN", message: "You are not a party to this parcel." });
      const rows = await q.listMessages(parcel.id);
      return rows.map((m) => ({ ...m, mine: m.senderId === ctx.user.id }));
    }),

  send: protectedProcedure
    .input(z.object({ parcelId: z.string().uuid(), body: z.string().min(1).max(2000) }))
    .mutation(async ({ ctx, input }) => {
      const parcel = await q.getParcel(input.parcelId);
      if (!parcel) throw new TRPCError({ code: "NOT_FOUND", message: "Parcel not found." });
      if (parcel.senderId !== ctx.user.id && parcel.travellerId !== ctx.user.id)
        throw new TRPCError({ code: "FORBIDDEN", message: "You are not a party to this parcel." });
      const row = await q.addMessage(parcel.id, ctx.user.id, input.body.trim());
      const other = parcel.senderId === ctx.user.id ? parcel.travellerId : parcel.senderId;
      if (other) {
        await q.notify(other, {
          title: "New message",
          body: input.body.slice(0, 120),
          link: `/parcel/${parcel.id}`,
        });
      }
      return row;
    }),
});

// ── notifications ───────────────────────────────────────────────────────────

const notificationsRouter = router({
  list: protectedProcedure.query(({ ctx }) => q.listNotifications(ctx.user.id)),
  markRead: protectedProcedure.mutation(({ ctx }) => q.markNotificationsRead(ctx.user.id)),
});

// ── reports ─────────────────────────────────────────────────────────────────

const reportsRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        targetUserId: z.string().uuid(),
        parcelId: z.string().uuid().optional().nullable(),
        reason: z.string().min(2).max(80),
        details: z.string().max(1000).optional().nullable(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (input.targetUserId === ctx.user.id)
        throw new TRPCError({ code: "BAD_REQUEST", message: "You cannot report yourself." });
      return q.createReport({ reporterId: ctx.user.id, ...input });
    }),
});

// ── home ────────────────────────────────────────────────────────────────────

const homeRouter = router({
  stats: publicProcedure.query(() => q.homeStats()),
});

// ── admin ───────────────────────────────────────────────────────────────────

const adminRouter = router({
  stats: adminProcedure.query(() => q.adminStats()),
  users: adminProcedure.query(() => q.adminListUsers()),
  journeys: adminProcedure.query(() => q.adminListJourneys()),
  parcels: adminProcedure.query(() => q.adminListParcels()),
  reports: adminProcedure.query(() => q.adminListReports()),

  setUserFlags: adminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        verified: z.boolean().optional(),
        blocked: z.boolean().optional(),
        role: z.enum(["user", "admin"]).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (input.userId === ctx.user.id && input.role === "user")
        throw new TRPCError({ code: "BAD_REQUEST", message: "You cannot demote yourself." });
      const { userId, ...patch } = input;
      const row = await q.adminSetProfileFlag(userId, patch);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "User not found." });
      return row;
    }),

  setReportStatus: adminProcedure
    .input(z.object({ id: z.string().uuid(), status: z.enum(["open", "resolved", "dismissed"]) }))
    .mutation(async ({ input }) => {
      const row = await q.adminSetReportStatus(input.id, input.status);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Report not found." });
      return row;
    }),
});

// ── files ───────────────────────────────────────────────────────────────────

export function sanitizeBasename(name: string): string {
  const last = name.split(/[/\\]/).pop() ?? "";
  const dot = last.lastIndexOf(".");
  const rawStem = dot > 0 ? last.slice(0, dot) : last;
  const rawExt = dot > 0 ? last.slice(dot + 1) : "";
  const stem = rawStem.replace(/[^A-Za-z0-9._-]/g, "").replace(/^\.+/, "") || "upload";
  const ext = rawExt.replace(/[^A-Za-z0-9]/g, "").slice(0, 10);
  return ext ? `${stem}.${ext}` : stem;
}

const filesRouter = router({
  uploadUrl: protectedProcedure
    .input(z.object({ name: z.string().min(1), contentType: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const key = `${crypto.randomUUID()}-${sanitizeBasename(input.name)}`;
      try {
        const { uploadUrl, publicPath } = await storagePutUrl(key, input.contentType, {
          ownerId: ctx.user.id,
        });
        return { key, uploadUrl, publicPath };
      } catch (e) {
        if (e instanceof StorageError && e.code === "failed") {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "That file type is not accepted. Use PNG, JPEG, WebP, GIF or AVIF.",
          });
        }
        throw e;
      }
    }),

  commit: protectedProcedure
    .input(z.object({ key: z.string().min(1), name: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      try {
        return await storageCommit(input.key, { ownerId: ctx.user.id, name: input.name });
      } catch (e) {
        if (e instanceof StorageError && e.code === "not_found")
          throw new TRPCError({ code: "NOT_FOUND", message: "Upload not found — did the PUT succeed?" });
        if (e instanceof StorageError && e.code === "forbidden")
          throw new TRPCError({ code: "FORBIDDEN", message: "That key belongs to another user." });
        throw e;
      }
    }),

  list: protectedProcedure.query(({ ctx }) => storageListByOwner(ctx.user.id)),

  remove: protectedProcedure
    .input(z.object({ key: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      try {
        return await storageDeleteOwned(ctx.user.id, input.key);
      } catch (e) {
        if (e instanceof StorageError && e.code === "forbidden")
          throw new TRPCError({ code: "BAD_REQUEST", message: "Malformed key." });
        throw e;
      }
    }),
});

export const appRouter = router({
  auth: authRouter,
  profile: profileRouter,
  locations: locationsRouter,
  journeys: journeysRouter,
  parcels: parcelsRouter,
  requests: requestsRouter,
  messages: messagesRouter,
  notifications: notificationsRouter,
  reports: reportsRouter,
  home: homeRouter,
  admin: adminRouter,
  files: filesRouter,
});

export type AppRouter = typeof appRouter;
