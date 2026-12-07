import { describe, expect, it, vi } from "vitest";
import { TRPCError } from "@trpc/server";

// GO PARCEL business rules: OTP handover, ownership guards, and the
// accept-a-request transition. _core leaves are mocked; ../db is mocked with
// the exact functions routers.ts calls, so these assert the router's own
// decisions (who may do what, in which order) rather than a re-implementation.

vi.mock("./_core/auth", () => {
  class AuthError extends Error {}
  return {
    authProvider: () => ({ login: vi.fn(), logout: vi.fn(), getSession: vi.fn() }),
    registerLocalUser: vi.fn(),
    AuthError,
    EmailTakenError: class EmailTakenError extends AuthError {},
  };
});

vi.mock("./_core/storage", () => ({
  storageCommit: vi.fn(),
  storageDeleteOwned: vi.fn(),
  storageListByOwner: vi.fn(),
  storagePutUrl: vi.fn(),
  StorageError: class StorageError extends Error {
    code: string;
    constructor(message: string, code: string) {
      super(message);
      this.code = code;
    }
  },
}));

const db = vi.hoisted(() => ({
  getParcel: vi.fn(),
  getJourney: vi.fn(),
  getProfile: vi.fn(),
  advanceParcel: vi.fn(),
  cancelParcel: vi.fn(),
  acceptRequest: vi.fn(),
  createRequest: vi.fn(),
  createParcel: vi.fn(),
  createJourney: vi.fn(),
  notify: vi.fn(),
  getRequest: vi.fn(),
  rejectRequest: vi.fn(),
  withdrawRequest: vi.fn(),
  setJourneyStatus: vi.fn(),
  listMessages: vi.fn(),
  addMessage: vi.fn(),
  parcelEvents: vi.fn(),
  requestsForParcel: vi.fn(),
  requestsForJourney: vi.fn(),
  requestsForTraveller: vi.fn(),
  requestsForSender: vi.fn(),
  publicProfile: vi.fn(),
  contactFor: vi.fn(),
  profilesByIds: vi.fn(),
  listMyParcels: vi.fn(),
  listParcelsAsTraveller: vi.fn(),
  listMyJourneys: vi.fn(),
  searchJourneys: vi.fn(),
  searchLocations: vi.fn(),
  locationCount: vi.fn(),
  homeStats: vi.fn(),
  profileStats: vi.fn(),
  ensureProfile: vi.fn(),
  updateProfile: vi.fn(),
  createReport: vi.fn(),
  listNotifications: vi.fn(),
  markNotificationsRead: vi.fn(),
  adminStats: vi.fn(),
  adminListUsers: vi.fn(),
  adminListJourneys: vi.fn(),
  adminListParcels: vi.fn(),
  adminListReports: vi.fn(),
  adminSetProfileFlag: vi.fn(),
  adminSetReportStatus: vi.fn(),
  newOtp: vi.fn(),
}));

vi.mock("./db", () => db);

const { appRouter } = await import("./routers");

const SENDER = "11111111-1111-4111-8111-111111111111";
const TRAVELLER = "22222222-2222-4222-8222-222222222222";
const STRANGER = "33333333-3333-4333-8333-333333333333";
const PARCEL = "44444444-4444-4444-8444-444444444444";
const JOURNEY = "55555555-5555-4555-8555-555555555555";

function caller(userId: string | null) {
  return appRouter.createCaller({
    c: {} as never,
    db: {} as never,
    user: userId ? ({ id: userId, email: "x@y.z", name: "X", role: "user" } as never) : null,
  });
}

function parcel(over: Record<string, unknown> = {}) {
  return {
    id: PARCEL,
    senderId: SENDER,
    travellerId: TRAVELLER,
    journeyId: JOURNEY,
    status: "accepted",
    pickupOtp: "123456",
    deliveryOtp: "654321",
    pickupName: "Patna",
    dropName: "Pune",
    category: "documents",
    weightKg: 1,
    budget: 200,
    photoUrls: [],
    pickedUpAt: null,
    deliveredAt: null,
    createdAt: new Date(),
    ...over,
  };
}

describe("parcels.advance — OTP handover", () => {
  it("refuses a wrong pickup OTP", async () => {
    db.advanceParcel.mockResolvedValueOnce({ error: "bad_otp" });
    const err = await caller(TRAVELLER)
      .parcels.advance({ id: PARCEL, next: "picked_up", otp: "000000" })
      .catch((e) => e);
    expect(err).toBeInstanceOf(TRPCError);
    expect((err as TRPCError).code).toBe("BAD_REQUEST");
    expect((err as TRPCError).message).toMatch(/OTP/i);
  });

  it("refuses a sender trying to move the parcel themselves", async () => {
    db.advanceParcel.mockResolvedValueOnce({ error: "forbidden" });
    const err = await caller(SENDER)
      .parcels.advance({ id: PARCEL, next: "picked_up", otp: "123456" })
      .catch((e) => e);
    expect((err as TRPCError).code).toBe("FORBIDDEN");
  });

  it("refuses skipping a step (delivered before pickup)", async () => {
    db.advanceParcel.mockResolvedValueOnce({ error: "bad_state" });
    const err = await caller(TRAVELLER)
      .parcels.advance({ id: PARCEL, next: "delivered", otp: "654321" })
      .catch((e) => e);
    expect((err as TRPCError).code).toBe("BAD_REQUEST");
  });

  it("notifies the sender when the traveller confirms pickup", async () => {
    db.advanceParcel.mockResolvedValueOnce({ parcel: parcel({ status: "picked_up" }) });
    db.notify.mockResolvedValueOnce(undefined);
    const res = await caller(TRAVELLER).parcels.advance({
      id: PARCEL,
      next: "picked_up",
      otp: "123456",
    });
    expect(res.status).toBe("picked_up");
    expect(db.notify).toHaveBeenCalledWith(SENDER, expect.objectContaining({ title: "Parcel picked up" }));
  });
});

describe("parcels.get — party-only access", () => {
  it("hides the OTPs from the traveller", async () => {
    db.getParcel.mockResolvedValueOnce(parcel());
    db.parcelEvents.mockResolvedValueOnce([]);
    db.requestsForParcel.mockResolvedValueOnce([]);
    db.getJourney.mockResolvedValueOnce(null);
    db.contactFor.mockResolvedValueOnce({ userId: SENDER, fullName: "S", phone: "999" });
    db.publicProfile.mockResolvedValue({ userId: SENDER, fullName: "S" });

    const res = await caller(TRAVELLER).parcels.get({ id: PARCEL });
    expect(res.otps).toBeNull();
    expect(res.isTraveller).toBe(true);
  });

  it("shows both OTPs to the sender", async () => {
    db.getParcel.mockResolvedValueOnce(parcel());
    db.parcelEvents.mockResolvedValueOnce([]);
    db.requestsForParcel.mockResolvedValueOnce([]);
    db.getJourney.mockResolvedValueOnce(null);
    db.contactFor.mockResolvedValueOnce({ userId: TRAVELLER, fullName: "T", phone: "888" });
    db.publicProfile.mockResolvedValue({ userId: TRAVELLER, fullName: "T" });

    const res = await caller(SENDER).parcels.get({ id: PARCEL });
    expect(res.otps).toEqual({ pickup: "123456", delivery: "654321" });
  });

  it("refuses a stranger", async () => {
    db.getParcel.mockResolvedValueOnce(parcel());
    db.requestsForParcel.mockResolvedValueOnce([]);
    const err = await caller(STRANGER).parcels.get({ id: PARCEL }).catch((e) => e);
    expect((err as TRPCError).code).toBe("FORBIDDEN");
  });
});

describe("requests.create — traveller offers on a parcel", () => {
  it("refuses carrying your own parcel", async () => {
    db.getParcel.mockResolvedValueOnce(parcel({ senderId: TRAVELLER, travellerId: null, status: "pending" }));
    const err = await caller(TRAVELLER)
      .requests.create({ parcelId: PARCEL, journeyId: JOURNEY })
      .catch((e) => e);
    expect((err as TRPCError).code).toBe("BAD_REQUEST");
  });

  it("refuses a parcel that already has a traveller", async () => {
    db.getParcel.mockResolvedValueOnce(parcel({ status: "accepted" }));
    const err = await caller(TRAVELLER)
      .requests.create({ parcelId: PARCEL, journeyId: JOURNEY })
      .catch((e) => e);
    expect((err as TRPCError).code).toBe("BAD_REQUEST");
  });

  it("refuses a journey that is not the caller's", async () => {
    db.getParcel.mockResolvedValueOnce(parcel({ travellerId: null, status: "pending" }));
    db.getJourney.mockResolvedValueOnce({ id: JOURNEY, travellerId: STRANGER, status: "active" });
    const err = await caller(TRAVELLER)
      .requests.create({ parcelId: PARCEL, journeyId: JOURNEY })
      .catch((e) => e);
    expect((err as TRPCError).code).toBe("FORBIDDEN");
  });
});

describe("requests.invite — sender asks a traveller", () => {
  it("creates the incoming request and notifies the traveller", async () => {
    db.getParcel.mockResolvedValueOnce(
      parcel({ status: "pending", travellerId: null, senderId: SENDER }),
    );
    db.getJourney.mockResolvedValueOnce({
      id: JOURNEY,
      travellerId: TRAVELLER,
      fromName: "Nagpur",
      toName: "Pune",
      status: "active",
    });
    const request = {
      id: "66666666-6666-4666-8666-666666666666",
      parcelId: PARCEL,
      journeyId: JOURNEY,
      travellerId: TRAVELLER,
      senderId: SENDER,
      status: "pending",
    };
    db.createRequest.mockResolvedValueOnce(request);
    db.notify.mockResolvedValueOnce(undefined);

    await expect(
      caller(SENDER).requests.invite({ parcelId: PARCEL, journeyId: JOURNEY }),
    ).resolves.toEqual(request);
    expect(db.createRequest).toHaveBeenCalledWith({
      parcelId: PARCEL,
      journeyId: JOURNEY,
      travellerId: TRAVELLER,
      senderId: SENDER,
    });
    expect(db.notify).toHaveBeenCalledWith(
      TRAVELLER,
      expect.objectContaining({ title: "New parcel request", link: `/journey/${JOURNEY}` }),
    );
  });
});

describe("requests.accept — assignment", () => {
  it("refuses a sender accepting their own request", async () => {
    db.acceptRequest.mockResolvedValueOnce({ error: "forbidden" });
    const err = await caller(SENDER)
      .requests.accept({ id: "66666666-6666-4666-8666-666666666666" })
      .catch((e) => e);
    expect((err as TRPCError).code).toBe("FORBIDDEN");
  });

  it("reports a conflict when the parcel was taken meanwhile", async () => {
    db.acceptRequest.mockResolvedValueOnce({ error: "parcel_taken" });
    const err = await caller(TRAVELLER)
      .requests.accept({ id: "66666666-6666-4666-8666-666666666666" })
      .catch((e) => e);
    expect((err as TRPCError).code).toBe("CONFLICT");
  });
});

describe("parcels.cancel", () => {
  it("refuses a traveller cancelling the sender's parcel", async () => {
    db.cancelParcel.mockResolvedValueOnce({ error: "forbidden" });
    const err = await caller(TRAVELLER).parcels.cancel({ id: PARCEL }).catch((e) => e);
    expect((err as TRPCError).code).toBe("FORBIDDEN");
  });
});

describe("admin — role gate", () => {
  it("refuses a non-admin", async () => {
    const err = await caller(TRAVELLER).admin.stats().catch((e) => e);
    expect((err as TRPCError).code).toBe("FORBIDDEN");
  });

  it("allows an admin", async () => {
    db.adminStats.mockResolvedValueOnce({ users: 3 });
    const admin = appRouter.createCaller({
      c: {} as never,
      db: {} as never,
      user: { id: SENDER, email: "a@b.c", name: "A", role: "admin" } as never,
    });
    await expect(admin.admin.stats()).resolves.toEqual({ users: 3 });
  });
});

describe("messages — party-only", () => {
  it("refuses a stranger reading the chat", async () => {
    db.getParcel.mockResolvedValueOnce(parcel());
    const err = await caller(STRANGER)
      .messages.list({ parcelId: PARCEL })
      .catch((e) => e);
    expect((err as TRPCError).code).toBe("FORBIDDEN");
  });
});

describe("sender note — visible to the traveller before accepting", () => {
  it("stores the note the sender writes", async () => {
    db.getProfile.mockResolvedValueOnce({ blocked: false });
    db.createParcel.mockResolvedValueOnce(
      parcel({ status: "pending", senderNote: "Fragile — call first." }),
    );
    await caller(SENDER).parcels.create({
      pickupName: "Nagpur",
      dropName: "Pune",
      category: "documents",
      weightKg: 1,
      budget: 200,
      photoUrls: [],
      senderNote: "Fragile — call first.",
    });
    expect(db.createParcel).toHaveBeenCalledWith(
      SENDER,
      expect.objectContaining({ senderNote: "Fragile — call first." }),
    );
  });

  it("returns the note on the journey's incoming request", async () => {
    db.getJourney.mockResolvedValueOnce({
      id: JOURNEY,
      travellerId: TRAVELLER,
      fromName: "Nagpur",
      toName: "Pune",
      status: "active",
    });
    db.publicProfile.mockResolvedValueOnce({ fullName: "Traveller" });
    db.requestsForJourney.mockResolvedValueOnce([
      { id: "req-1", parcelId: PARCEL, journeyId: JOURNEY, status: "pending", senderId: SENDER },
    ]);
    db.getParcel.mockResolvedValueOnce(
      parcel({
        status: "pending",
        travellerId: null,
        senderNote: "Hand over to my brother at the gate.",
      }),
    );
    db.profilesByIds.mockResolvedValueOnce(new Map([[SENDER, { fullName: "Sender" }]]));

    const res = await caller(TRAVELLER).journeys.get({ id: JOURNEY });
    expect(res.requests[0]?.parcel?.senderNote).toBe("Hand over to my brother at the gate.");
  });

  it("returns the note on the parcel detail for both parties", async () => {
    db.getParcel.mockResolvedValue(parcel({ senderNote: "Keep upright." }));
    db.parcelEvents.mockResolvedValue([]);
    db.requestsForParcel.mockResolvedValue([]);
    db.getJourney.mockResolvedValue(null);
    db.contactFor.mockResolvedValue(null);
    db.publicProfile.mockResolvedValue({ fullName: "X" });

    const asSender = await caller(SENDER).parcels.get({ id: PARCEL });
    const asTraveller = await caller(TRAVELLER).parcels.get({ id: PARCEL });
    expect(asSender.parcel.senderNote).toBe("Keep upright.");
    expect(asTraveller.parcel.senderNote).toBe("Keep upright.");
  });
});

describe("handover OTPs never leave the server on a parcel row", () => {
  it("strips both OTPs from the parcel a traveller sees on their journey", async () => {
    db.getJourney.mockResolvedValueOnce({
      id: JOURNEY,
      travellerId: TRAVELLER,
      fromName: "Nagpur",
      toName: "Pune",
      status: "active",
    });
    db.publicProfile.mockResolvedValueOnce({ fullName: "Traveller" });
    db.requestsForJourney.mockResolvedValueOnce([
      { id: "req-1", parcelId: PARCEL, journeyId: JOURNEY, status: "pending", senderId: SENDER },
    ]);
    db.getParcel.mockResolvedValueOnce(parcel({ status: "pending", travellerId: null }));
    db.profilesByIds.mockResolvedValueOnce(new Map([[SENDER, { fullName: "Sender" }]]));

    const res = await caller(TRAVELLER).journeys.get({ id: JOURNEY });
    const p = res.requests[0]?.parcel as Record<string, unknown>;
    expect(p.pickupOtp).toBeUndefined();
    expect(p.deliveryOtp).toBeUndefined();
  });

  it("strips both OTPs from the traveller's own parcel list", async () => {
    db.listParcelsAsTraveller.mockResolvedValueOnce([parcel()]);
    const rows = await caller(TRAVELLER).parcels.asTraveller();
    expect((rows[0] as Record<string, unknown>).pickupOtp).toBeUndefined();
    expect((rows[0] as Record<string, unknown>).deliveryOtp).toBeUndefined();
  });

  it("strips both OTPs from parcels.get for the assigned traveller", async () => {
    db.getParcel.mockResolvedValueOnce(parcel());
    db.parcelEvents.mockResolvedValueOnce([]);
    db.requestsForParcel.mockResolvedValueOnce([]);
    db.getJourney.mockResolvedValueOnce(null);
    db.contactFor.mockResolvedValueOnce(null);
    db.publicProfile.mockResolvedValue({ fullName: "X" });

    const res = await caller(TRAVELLER).parcels.get({ id: PARCEL });
    expect((res.parcel as Record<string, unknown>).pickupOtp).toBeUndefined();
    expect((res.parcel as Record<string, unknown>).deliveryOtp).toBeUndefined();
  });
});

describe("parcels.get — a traveller reviewing their own pending request", () => {
  it("lets a traveller with a request read the parcel and its note", async () => {
    db.getParcel.mockResolvedValueOnce(
      parcel({ status: "pending", travellerId: null, senderNote: "Call before pickup." }),
    );
    db.requestsForParcel.mockResolvedValueOnce([
      { id: "req-1", parcelId: PARCEL, journeyId: JOURNEY, travellerId: TRAVELLER, status: "pending" },
    ]);
    db.parcelEvents.mockResolvedValueOnce([]);
    db.getJourney.mockResolvedValueOnce(null);
    db.publicProfile.mockResolvedValue({ fullName: "X" });

    const res = await caller(TRAVELLER).parcels.get({ id: PARCEL });
    expect(res.hasRequest).toBe(true);
    expect(res.isTraveller).toBe(false);
    expect(res.parcel.senderNote).toBe("Call before pickup.");
    // Not a party yet: no contact details, no OTPs.
    expect(res.contact).toBeNull();
    expect(res.otps).toBeNull();
  });

  it("still refuses a traveller with no request on the parcel", async () => {
    db.getParcel.mockResolvedValueOnce(parcel({ status: "pending", travellerId: null }));
    db.requestsForParcel.mockResolvedValueOnce([
      { id: "req-9", parcelId: PARCEL, journeyId: JOURNEY, travellerId: STRANGER, status: "pending" },
    ]);
    const err = await caller(TRAVELLER).parcels.get({ id: PARCEL }).catch((e) => e);
    expect((err as TRPCError).code).toBe("FORBIDDEN");
  });
});

describe("admin parcels — sender note visible to admins", () => {
  it("surfaces the sender's note in the admin parcel list", async () => {
    db.adminListParcels.mockResolvedValueOnce([
      {
        id: PARCEL,
        pickupName: "Nagpur",
        dropName: "Pune",
        category: "documents",
        description: "Sealed envelope",
        senderNote: "Fragile — call before pickup.",
        weightKg: 1,
        status: "pending",
        budget: 200,
        senderId: SENDER,
        senderName: "Sender",
        createdAt: new Date(),
      },
    ]);
    const admin = appRouter.createCaller({
      c: {} as never,
      db: {} as never,
      user: { id: SENDER, email: "a@b.c", name: "A", role: "admin" } as never,
    });
    const rows = await admin.admin.parcels();
    expect(rows[0]?.senderNote).toBe("Fragile — call before pickup.");
  });
});
