const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export type TeamUser = {
  id: string;
  email: string;
  name: string;
  teamName: string;
  teamProfileId?: string;
  logoPath?: string | null;
  role: string;
  emailVerified?: boolean;
};

export type RequestStatus =
  | "new"
  | "in_review"
  | "quoted"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "rejected";

export type TravellerInput = {
  firstName: string;
  lastName: string;
  type: string;
  documentNumber: string;
  dietary: string;
  category: "adult" | "child" | "infant";
};

export type TravellerRecord = {
  id: string;
  index: number;
  category: "adult" | "child" | "infant";
  firstName: string;
  lastName: string;
  type: string;
  documentNumber: string | null;
  dietary: string | null;
};

export type RequestEvent = {
  id: string;
  action: string;
  fromStatus: string | null;
  toStatus: string | null;
  note: string | null;
  actorRole: string | null;
  actorName: string | null;
  createdAt: string;
};

export type TeamRequest = {
  id: string;
  reference: string;
  team: string;
  event: string;
  from: string | null;
  location: string;
  departure: string | null;
  returnDate: string | null;
  people: number;
  status: RequestStatus;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  contact: { name: string | null; email: string | null; phone: string | null };
  travellers?: TravellerRecord[];
  events?: RequestEvent[];
};

export type TeamProfile = {
  id: string;
  name: string;
  sport: string;
  country: string;
  city: string | null;
  logoPath: string | null;
  createdAt: string;
  admin: { name: string; email: string };
  requestCounts: Record<string, number>;
  isTeamSport: boolean;
  maxPlayers: number | null;
  editionId: string | null;
  edition: string | null;
  ageCategory: string | null;
  coach: { name: string | null; email: string | null; phone: string | null };
  rosterSubmittedAt: string | null;
};

export type TeamDetailsInput = {
  editionId?: string | null;
  ageCategory?: string | null;
  coachName?: string | null;
  coachEmail?: string | null;
  coachPhone?: string | null;
};

export type Edition = { id: string; name: string; isOpen: boolean };

export type Player = {
  id: string;
  fullName: string;
  dateOfBirth: string | null;
  jerseyNumber: string | null;
  position: string | null;
  photoUrl: string | null;
  hasDocument: boolean;
};

export type RosterStatus = "draft" | "submitted" | "approved" | "changes_requested";

export type Roster = {
  limit: number;
  players: Player[];
  submittedAt: string | null;
  status: RosterStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
};

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Turns an API-relative path (like a logo path) into a full URL. */
export function apiUrl(path?: string | null): string | null {
  if (!path) return null;
  return path.startsWith("http") ? path : `${API_URL}${path}`;
}

// ---- session -------------------------------------------------------------
const TOKEN_KEY = "sportinuity_team_token";
const USER_KEY = "sportinuity_team_user";
export const AUTH_EVENT = "sportinuity:auth";

function announce() {
  if (typeof window !== "undefined")
    window.dispatchEvent(new Event(AUTH_EVENT));
}

export function getTeamToken() {
  return typeof window === "undefined" ? null : sessionStorage.getItem(TOKEN_KEY);
}
export function getTeamUser(): TeamUser | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(sessionStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}
export function saveTeamSession(token: string, user: TeamUser) {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  announce();
}
export function updateStoredUser(patch: Partial<TeamUser>) {
  const current = getTeamUser();
  if (!current) return;
  sessionStorage.setItem(USER_KEY, JSON.stringify({ ...current, ...patch }));
  announce();
}
// Whether this team's sport has a squad, remembered for the session so the
// header doesn't ask the server on every page.
const SQUAD_KEY = "sportinuity_team_squad";
export function getCachedHasSquad(teamId?: string): boolean | null {
  if (typeof window === "undefined" || !teamId) return null;
  try {
    const stored = JSON.parse(sessionStorage.getItem(SQUAD_KEY) || "null");
    return stored && stored.teamId === teamId ? !!stored.value : null;
  } catch {
    return null;
  }
}
export function setCachedHasSquad(teamId: string | undefined, value: boolean) {
  if (typeof window === "undefined" || !teamId) return;
  try {
    sessionStorage.setItem(SQUAD_KEY, JSON.stringify({ teamId, value }));
  } catch {
    /* ignore */
  }
}

export function clearTeamSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(SQUAD_KEY);
  announce();
}

// ---- http ----------------------------------------------------------------
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function request<T = any>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getTeamToken();
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError(
      "We couldn't reach the server. Check your connection and try again.",
      0,
    );
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // An expired or revoked session: forget it so the UI asks to sign in again.
    if (response.status === 401 && token && !path.includes("/login"))
      clearTeamSession();
    throw new ApiError(data.message || "Request failed", response.status, data.code);
  }
  return data as T;
}

// ---- account -------------------------------------------------------------
export async function registerTeam(body: {
  teamName: string;
  name: string;
  email: string;
  password: string;
  sport: string;
  country: string;
  city?: string;
} & TeamDetailsInput) {
  return request<{ token: string; user: TeamUser }>("/api/auth/team/register", {
    method: "POST",
    body: JSON.stringify(body),
  });
}
export async function loginTeam(body: { email: string; password: string }) {
  return request<{ token: string; user: TeamUser }>("/api/auth/team/login", {
    method: "POST",
    body: JSON.stringify(body),
  });
}
// ---- password reset and email verification ---------------------------------
export async function forgotTeamPassword(email: string) {
  return request<{ message: string }>("/api/auth/password/forgot", { method: "POST", body: JSON.stringify({ email, audience: "team" }) });
}
export async function resetTeamPassword(token: string, newPassword: string) {
  return request("/api/auth/password/reset", { method: "POST", body: JSON.stringify({ token, newPassword }) });
}
export async function verifyTeamEmail(token: string) {
  return request<{ verified: boolean }>("/api/auth/verify-email", { method: "POST", body: JSON.stringify({ token }) });
}
export async function resendTeamVerification() {
  return request<{ sent?: boolean; alreadyVerified?: boolean }>("/api/auth/verify-email/resend", { method: "POST" });
}
export async function getTeamSession() {
  const result = await request<{ user: TeamUser }>("/api/auth/team/me");
  updateStoredUser(result.user);
  return result;
}

// ---- team profile --------------------------------------------------------
export async function getTeamProfile() {
  const profile = (await request<{ data: TeamProfile }>("/api/team/profile")).data;
  setCachedHasSquad(profile.id, profile.isTeamSport);
  return profile;
}
export async function updateTeamProfile(patch: {
  name?: string;
  sport?: string;
  country?: string;
  city?: string | null;
  adminName?: string;
} & TeamDetailsInput & {
  /** data URL to set a new logo, null to remove it, omit to keep it */
  logo?: string | null;
}) {
  const result = await request<{ data: TeamProfile }>("/api/team/profile", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  updateStoredUser({
    teamName: result.data.name,
    name: result.data.admin.name,
    logoPath: result.data.logoPath,
  });
  setCachedHasSquad(result.data.id, result.data.isTeamSport);
  return result.data;
}

// ---- requests ------------------------------------------------------------
export async function listTeamRequests(
  params: { status?: string; q?: string; limit?: number; offset?: number } = {},
) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  return request<{
    data: TeamRequest[];
    total: number;
    counts: Record<string, number>;
  }>(`/api/team/requests?${search}`);
}
export async function getTeamRequest(reference: string) {
  return (
    await request<{ data: TeamRequest }>(
      `/api/team/requests/${encodeURIComponent(reference)}`,
    )
  ).data;
}
export async function cancelTeamRequest(reference: string, reason?: string) {
  return (
    await request<{ data: TeamRequest }>(
      `/api/team/requests/${encodeURIComponent(reference)}/cancel`,
      { method: "POST", body: JSON.stringify({ reason }) },
    )
  ).data;
}
export async function createTeamRequest(body: {
  event: string;
  location: string;
  from?: string;
  departure?: string;
  returnDate?: string;
  contact: { name: string; email: string; phone: string };
  travellers: TravellerInput[];
}) {
  return (
    await request<{ data: TeamRequest }>("/api/team/requests", {
      method: "POST",
      body: JSON.stringify(body),
    })
  ).data;
}

// ---- saved draft (the "cart") --------------------------------------------
export async function getServerDraft() {
  return request<{ data: unknown | null; updatedAt: string | null }>(
    "/api/team/draft",
  );
}
export async function saveServerDraft(draft: unknown) {
  return request<{ updatedAt: string }>("/api/team/draft", {
    method: "PUT",
    body: JSON.stringify(draft),
  });
}
export async function deleteServerDraft() {
  return request<void>("/api/team/draft", { method: "DELETE" });
}

// ---- invoices (issued ones only; drafts are never visible to teams) ---------------
export type InvoiceStatus = "issued" | "paid" | "void";

export type TeamInvoice = {
  id: string;
  number: string;
  status: InvoiceStatus;
  requestReference: string;
  currency: string;
  taxRate: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  notes: string | null;
  issueDate: string | null;
  dueDate: string | null;
  paidAt: string | null;
  voidReason: string | null;
  items: { description: string; quantity: number; unitPrice: number; lineTotal: number }[];
};

export async function listRequestInvoices(reference: string) {
  return (
    await request<{ data: TeamInvoice[] }>(
      `/api/team/requests/${encodeURIComponent(reference)}/invoices`,
    )
  ).data;
}

/** The PDF is behind the login, so it's fetched with the token and saved from a blob. */
export async function downloadInvoicePdf(invoice: { id: string; number: string }) {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/team/invoices/${invoice.id}/pdf`, {
      headers: { Authorization: `Bearer ${getTeamToken()}` },
    });
  } catch {
    throw new ApiError("We couldn't reach the server. Check your connection and try again.", 0);
  }
  if (!response.ok) {
    if (response.status === 401) clearTeamSession();
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.message || "Could not download the invoice", response.status);
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = `${invoice.number}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// ---- registration options + squad ---------------------------------------------
export async function getEditions() {
  return (
    await request<{ data: { editions: Edition[] } }>("/api/registration-options")
  ).data.editions;
}

export async function getRoster() {
  return (await request<{ data: Roster }>("/api/team/players")).data;
}
export type PlayerInput = {
  fullName: string;
  dateOfBirth?: string;
  jerseyNumber?: string;
  position?: string;
  /** data URLs; omit on edit to keep the saved file */
  photo?: string;
  document?: string;
};
export async function addPlayer(body: PlayerInput) {
  return (
    await request<{ data: Player }>("/api/team/players", {
      method: "POST",
      body: JSON.stringify(body),
    })
  ).data;
}
export async function updatePlayer(id: string, body: PlayerInput) {
  return (
    await request<{ data: Player }>(`/api/team/players/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    })
  ).data;
}
export async function deletePlayer(id: string) {
  return request<void>(`/api/team/players/${id}`, { method: "DELETE" });
}
export async function submitRoster() {
  return (
    await request<{ data: { submittedAt: string; status: RosterStatus } }>("/api/team/roster/submit", {
      method: "POST",
      body: JSON.stringify({ consent: true }),
    })
  ).data;
}

/** Documents are private, so they're fetched with the token and opened from a blob. */
export async function openPlayerDocument(id: string) {
  const win = window.open("", "_blank");
  try {
    const response = await fetch(`${API_URL}/api/team/players/${id}/document`, {
      headers: { Authorization: `Bearer ${getTeamToken()}` },
    });
    if (!response.ok) throw new ApiError("Could not open the document", response.status);
    const url = URL.createObjectURL(await response.blob());
    if (win) win.location.href = url;
    else window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    win?.close();
    throw error;
  }
}

// ---- rooming ------------------------------------------------------------------
export type TeamRoomType = "single" | "double" | "twin" | "triple" | "quad" | "custom";

export type TeamRoomingTraveller = {
  id: string;
  index: number;
  category: string;
  firstName: string;
  lastName: string;
  type: string;
};

export type TeamRooming = {
  reference: string;
  status: "draft" | "final";
  finalizedAt: string | null;
  canPropose: boolean;
  checkIn: string | null;
  checkOut: string | null;
  travellers: TeamRoomingTraveller[];
  proposals: { id: string; roomType: TeamRoomType | null; travellerIds: string[]; note: string | null }[];
  hotel: { name: string; description: string | null } | null;
  rooms: {
    id: string;
    label: string;
    roomType: TeamRoomType;
    capacity: number;
    notes: string | null;
    occupants: TeamRoomingTraveller[];
  }[];
  unassigned: TeamRoomingTraveller[];
};

export async function getRooming(reference: string) {
  return (
    await request<{ data: TeamRooming }>(`/api/team/requests/${encodeURIComponent(reference)}/rooming`)
  ).data;
}

export async function saveRoommates(
  reference: string,
  groups: { travellerIds: string[]; roomType?: TeamRoomType | null; note?: string | null }[],
) {
  return (
    await request<{ data: TeamRooming }>(`/api/team/requests/${encodeURIComponent(reference)}/roommates`, {
      method: "PUT",
      body: JSON.stringify({ groups }),
    })
  ).data;
}

export async function openRoomingPdf(reference: string) {
  // Open the tab first so the browser doesn't treat it as a pop-up.
  const tab = window.open("", "_blank");
  try {
    let response: Response;
    try {
      response = await fetch(`${API_URL}/api/team/requests/${encodeURIComponent(reference)}/rooming/pdf`, {
        headers: { Authorization: `Bearer ${getTeamToken()}` },
      });
    } catch {
      throw new ApiError("We couldn't reach the server. Check your connection and try again.", 0);
    }
    if (!response.ok) {
      if (response.status === 401) clearTeamSession();
      const data = await response.json().catch(() => ({}));
      throw new ApiError(data.message || "Could not open the rooming list", response.status);
    }
    const url = URL.createObjectURL(await response.blob());
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}

// ---- meals --------------------------------------------------------------------
export type TeamMealPlan = {
  reference: string;
  checkIn: string | null;
  checkOut: string | null;
  travellerCount: number;
  meals: {
    id: string;
    date: string;
    type: "breakfast" | "lunch" | "dinner" | "snack" | "packed";
    time: string | null;
    venue: string | null;
    headcount: number | null;
    menu: string | null;
  }[];
  dietary: { none: number; groups: { label: string; count: number; travellers: { id: string; name: string }[] }[] };
};

export async function getMeals(reference: string) {
  return (await request<{ data: TeamMealPlan }>(`/api/team/requests/${encodeURIComponent(reference)}/meals`)).data;
}

export async function openMealsPdf(reference: string) {
  const tab = window.open("", "_blank");
  try {
    let response: Response;
    try {
      response = await fetch(`${API_URL}/api/team/requests/${encodeURIComponent(reference)}/meals/pdf`, {
        headers: { Authorization: `Bearer ${getTeamToken()}` },
      });
    } catch {
      throw new ApiError("We couldn't reach the server. Check your connection and try again.", 0);
    }
    if (!response.ok) {
      if (response.status === 401) clearTeamSession();
      const data = await response.json().catch(() => ({}));
      throw new ApiError(data.message || "Could not open the meal plan", response.status);
    }
    const url = URL.createObjectURL(await response.blob());
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}

// ---- transport ----------------------------------------------------------------
export type TeamTransportLeg = {
  id: string;
  mode: "flight" | "transfer" | "coach" | "train" | "ferry" | "other";
  from: string;
  to: string;
  departDate: string;
  departTime: string | null;
  arriveDate: string | null;
  arriveTime: string | null;
  carrier: string | null;
  bookingReference: string | null;
  vehicle: string | null;
  driverName: string | null;
  driverPhone: string | null;
  meetingPoint: string | null;
  passengerCount: number;
  passengers: string[] | null;
};

export type TeamTransport = { reference: string; travellerCount: number; legs: TeamTransportLeg[] };

export async function getTransport(reference: string) {
  return (await request<{ data: TeamTransport }>(`/api/team/requests/${encodeURIComponent(reference)}/transport`)).data;
}

export async function openTransportPdf(reference: string) {
  const tab = window.open("", "_blank");
  try {
    let response: Response;
    try {
      response = await fetch(`${API_URL}/api/team/requests/${encodeURIComponent(reference)}/transport/pdf`, {
        headers: { Authorization: `Bearer ${getTeamToken()}` },
      });
    } catch {
      throw new ApiError("We couldn't reach the server. Check your connection and try again.", 0);
    }
    if (!response.ok) {
      if (response.status === 401) clearTeamSession();
      const data = await response.json().catch(() => ({}));
      throw new ApiError(data.message || "Could not open the transport plan", response.status);
    }
    const url = URL.createObjectURL(await response.blob());
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}

// ---- messages -----------------------------------------------------------------
export type TeamMessage = {
  id: string;
  from: "manager" | "team";
  mine: boolean;
  senderName: string;
  body: string;
  read: boolean;
  createdAt: string;
};

export async function getMessages(reference: string) {
  return (
    await request<{ data: { reference: string; messages: TeamMessage[] } }>(
      `/api/team/requests/${encodeURIComponent(reference)}/messages`,
    )
  ).data;
}

export async function postMessage(reference: string, body: string) {
  return (
    await request<{ data: { reference: string; messages: TeamMessage[] } }>(
      `/api/team/requests/${encodeURIComponent(reference)}/messages`,
      { method: "POST", body: JSON.stringify({ body }) },
    )
  ).data;
}

export async function getUnreadMessages() {
  return request<{ data: { reference: string; count: number }[]; total: number }>("/api/team/messages/unread");
}

// ---- Sports Travel (public: no login needed) ----------------------------------------
export type TripAudience = "fans" | "groups" | "organisers";
export type CustomerType = "fan" | "group" | "organiser";

export type PublicTrip = {
  slug: string;
  title: string;
  eventName: string | null;
  destination: string;
  country: string | null;
  startDate: string;
  endDate: string;
  summary: string | null;
  audiences: TripAudience[];
  priceCents: number;
  singleSupplementCents: number;
  currency: string;
  bookingDeadline: string | null;
  coverImageUrl: string | null;
  seatsLeft: number | null;
  bookingOpen: boolean;
};

export type PublicTripDetail = PublicTrip & {
  description: string | null;
  inclusions: string[];
  exclusions: string | null;
  itinerary: { dayNumber: number; kind: string; title: string; details: string | null; startTime: string | null }[];
};

export type TripBookingInput = {
  customerType: CustomerType;
  contactName: string;
  contactEmail: string | null;
  contactPhone: string | null;
  organisation: string | null;
  notes: string | null;
  travellers: {
    firstName: string;
    lastName: string;
    category: "adult" | "child";
    documentNumber: string | null;
    dietary: string | null;
    singleRoom: boolean;
  }[];
};

export type MyTripBooking = {
  reference: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  customerType: CustomerType;
  package: { title: string; slug: string; destination: string; eventName: string | null; startDate: string; endDate: string };
  contactName: string;
  contactEmail: string | null;
  contactPhone: string | null;
  organisation: string | null;
  currency: string;
  seats: number;
  singleRooms: number;
  totalCents: number;
  notes: string | null;
  cancelReason: string | null;
  createdAt: string;
  invoice: { number: string; status: "issued" | "paid" | "void"; issuedAt: string; dueDate: string | null; paidAt: string | null } | null;
  travellers: { firstName: string; lastName: string; category: string; singleRoom: boolean; dietary: string | null }[];
};

const travelJson = (body: unknown) => JSON.stringify(body);

export async function listTrips(params: { audience?: string; q?: string } = {}) {
  const qs = new URLSearchParams();
  if (params.audience) qs.set("audience", params.audience);
  if (params.q) qs.set("q", params.q);
  return (await request<{ data: PublicTrip[] }>(`/api/public/travel/trips${qs.toString() ? `?${qs}` : ""}`)).data;
}

export async function getTrip(slug: string) {
  return (await request<{ data: PublicTripDetail }>(`/api/public/travel/trips/${encodeURIComponent(slug)}`)).data;
}

export async function bookTrip(slug: string, body: TripBookingInput) {
  return (
    await request<{ data: { reference: string; totalCents: number; currency: string; seats: number } }>(
      `/api/public/travel/trips/${encodeURIComponent(slug)}/bookings`,
      { method: "POST", body: travelJson(body) },
    )
  ).data;
}

export async function lookupTripBooking(reference: string, contact: string) {
  return (
    await request<{ data: MyTripBooking }>("/api/public/travel/bookings/lookup", {
      method: "POST",
      body: travelJson({ reference, contact }),
    })
  ).data;
}

export async function downloadTripInvoice(reference: string, contact: string, number: string) {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/public/travel/bookings/lookup/invoice.pdf`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: travelJson({ reference, contact }),
    });
  } catch {
    throw new ApiError("We couldn't reach the server. Check your connection and try again.", 0);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.message || "Could not download the invoice", response.status);
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = `${number}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// ---- Events marketplace (public: no login needed) --------------------------------------
export type PublicEvent = {
  slug: string;
  title: string;
  category: string;
  sport: string | null;
  venue: string | null;
  city: string;
  country: string | null;
  startDate: string;
  endDate: string;
  startTime: string | null;
  summary: string | null;
  coverImageUrl: string | null;
  websiteUrl: string | null;
  organiserName: string | null;
  currency: string;
  services: string[];
  featured: boolean;
  cancelled: boolean;
  fromPriceCents: number | null;
  ticketsOpen: boolean;
};

export type PublicTicketType = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  maxPerOrder: number;
  onSale: boolean;
  soldOut: boolean;
  notYetOnSale: boolean;
  saleEnded: boolean;
  available: number | null;
};

export type PublicEventDetail = PublicEvent & {
  description: string | null;
  tickets: PublicTicketType[];
  trips: {
    slug: string;
    title: string;
    destination: string;
    startDate: string;
    endDate: string;
    summary: string | null;
    priceCents: number;
    currency: string;
    seatsLeft: number | null;
    bookingOpen: boolean;
  }[];
};

export type TicketOrderInput = {
  contactName: string;
  contactEmail: string | null;
  contactPhone: string | null;
  organisation: string | null;
  notes: string | null;
  items: { ticketTypeId: string; quantity: number }[];
};

export type MyTicketOrder = {
  reference: string;
  status: "pending" | "confirmed" | "cancelled";
  event: { title: string; slug: string; venue: string | null; city: string; startDate: string; endDate: string; startTime: string | null };
  contactName: string;
  contactEmail: string | null;
  contactPhone: string | null;
  organisation: string | null;
  currency: string;
  totalCents: number;
  ticketCount: number;
  notes: string | null;
  cancelReason: string | null;
  createdAt: string;
  items: { name: string; unitPriceCents: number; quantity: number }[];
  invoice: { number: string; status: "issued" | "paid" | "void"; issuedAt: string; dueDate: string | null; paidAt: string | null } | null;
  tickets: { code: string; ticketName: string; used: boolean }[];
};

export async function listEvents(params: { category?: string; q?: string } = {}) {
  const qs = new URLSearchParams();
  if (params.category) qs.set("category", params.category);
  if (params.q) qs.set("q", params.q);
  return (await request<{ data: PublicEvent[] }>(`/api/public/events${qs.toString() ? `?${qs}` : ""}`)).data;
}

export async function getEvent(slug: string) {
  return (await request<{ data: PublicEventDetail }>(`/api/public/events/${encodeURIComponent(slug)}`)).data;
}

export async function orderTickets(slug: string, body: TicketOrderInput) {
  return (
    await request<{ data: { reference: string; status: "pending" | "confirmed"; totalCents: number; currency: string; ticketCount: number } }>(
      `/api/public/events/${encodeURIComponent(slug)}/orders`,
      { method: "POST", body: JSON.stringify(body) },
    )
  ).data;
}

export async function lookupTicketOrder(reference: string, contact: string) {
  return (
    await request<{ data: MyTicketOrder }>("/api/public/events/orders/lookup", {
      method: "POST",
      body: JSON.stringify({ reference, contact }),
    })
  ).data;
}

async function downloadOrderFile(kind: "invoice" | "tickets", reference: string, contact: string, filename: string) {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/public/events/orders/lookup/${kind}.pdf`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, contact }),
    });
  } catch {
    throw new ApiError("We couldn't reach the server. Check your connection and try again.", 0);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.message || "Could not download the file", response.status);
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const downloadOrderInvoice = (reference: string, contact: string, number: string) =>
  downloadOrderFile("invoice", reference, contact, `${number}.pdf`);
export const downloadOrderTickets = (reference: string, contact: string) =>
  downloadOrderFile("tickets", reference, contact, `tickets-${reference}.pdf`);

// ---- Event organisers (own sign-in, separate from team accounts) ---------------------------
export type OrganiserUser = { id: string; email: string; name: string; organisation: string; phone: string | null; role: "organiser" };

const ORG_TOKEN_KEY = "sportinuity_organiser_token";
const ORG_USER_KEY = "sportinuity_organiser_user";
export const ORG_AUTH_EVENT = "sportinuity:organiser-auth";

export function getOrganiserToken() {
  return typeof window === "undefined" ? null : sessionStorage.getItem(ORG_TOKEN_KEY);
}
export function getOrganiserUser(): OrganiserUser | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(sessionStorage.getItem(ORG_USER_KEY) || "null");
  } catch {
    return null;
  }
}
export function saveOrganiserSession(token: string, user: OrganiserUser) {
  sessionStorage.setItem(ORG_TOKEN_KEY, token);
  sessionStorage.setItem(ORG_USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(ORG_AUTH_EVENT));
}
export function clearOrganiserSession() {
  sessionStorage.removeItem(ORG_TOKEN_KEY);
  sessionStorage.removeItem(ORG_USER_KEY);
  window.dispatchEvent(new Event(ORG_AUTH_EVENT));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function orgRequest<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getOrganiserToken();
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/organiser${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new ApiError("We couldn't reach the server. Check your connection and try again.", 0);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token && !path.includes("/login")) clearOrganiserSession();
    throw new ApiError(data.message || "Request failed", response.status);
  }
  return data as T;
}

export type OrgEventStatus = "draft" | "pending_review" | "published" | "cancelled" | "archived";
export type OrgTicketType = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  capacity: number | null;
  maxPerOrder: number;
  salesStart: string | null;
  salesEnd: string | null;
  active: boolean;
  sold: number;
};
export type OrgEvent = {
  id: string;
  slug: string | null;
  title: string;
  category: string;
  sport: string | null;
  venue: string | null;
  city: string;
  country: string | null;
  startDate: string;
  endDate: string;
  startTime: string | null;
  summary: string | null;
  description: string | null;
  coverImageUrl: string | null;
  websiteUrl: string | null;
  currency: string;
  services: string[];
  status: OrgEventStatus;
  reviewNote: string | null;
  ticketTypeCount: number;
  fromPriceCents: number | null;
  ticketsSold: number;
  tickets?: OrgTicketType[];
};
export type OrgEventInput = {
  title: string;
  category: string;
  sport: string | null;
  venue: string | null;
  city: string;
  country: string | null;
  startDate: string;
  endDate: string;
  startTime: string | null;
  summary: string | null;
  description: string | null;
  coverImageUrl: string | null;
  websiteUrl: string | null;
  currency: string;
  services: string[];
};
export type OrgTicketInput = {
  name: string;
  description: string | null;
  priceCents: number;
  capacity: number | null;
  maxPerOrder: number;
  salesStart: string | null;
  salesEnd: string | null;
  active: boolean;
};

export const organiserApi = {
  register: (body: { name: string; organisation: string; email: string; phone: string | null; password: string }) =>
    orgRequest<{ token: string; user: OrganiserUser }>("/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    orgRequest<{ token: string; user: OrganiserUser }>("/login", { method: "POST", body: JSON.stringify(body) }),
  me: async () => (await orgRequest<{ user: OrganiserUser }>("/me")).user,
  list: async () => (await orgRequest<{ data: OrgEvent[] }>("/events")).data,
  get: async (id: string) => (await orgRequest<{ data: OrgEvent }>(`/events/${id}`)).data,
  create: async (body: OrgEventInput) => (await orgRequest<{ data: OrgEvent }>("/events", { method: "POST", body: JSON.stringify(body) })).data,
  update: async (id: string, body: Partial<OrgEventInput>) =>
    (await orgRequest<{ data: OrgEvent }>(`/events/${id}`, { method: "PATCH", body: JSON.stringify(body) })).data,
  remove: (id: string) => orgRequest(`/events/${id}`, { method: "DELETE" }),
  submit: async (id: string) => (await orgRequest<{ data: OrgEvent }>(`/events/${id}/submit`, { method: "POST", body: "{}" })).data,
  withdraw: async (id: string) => (await orgRequest<{ data: OrgEvent }>(`/events/${id}/withdraw`, { method: "POST", body: "{}" })).data,
  addTicket: async (id: string, body: OrgTicketInput) =>
    (await orgRequest<{ data: OrgEvent }>(`/events/${id}/tickets`, { method: "POST", body: JSON.stringify(body) })).data,
  updateTicket: async (ticketId: string, body: Partial<OrgTicketInput>) =>
    (await orgRequest<{ data: OrgEvent }>(`/events/tickets/${ticketId}`, { method: "PATCH", body: JSON.stringify(body) })).data,
  removeTicket: async (ticketId: string) => (await orgRequest<{ data: OrgEvent }>(`/events/tickets/${ticketId}`, { method: "DELETE" })).data,
};
