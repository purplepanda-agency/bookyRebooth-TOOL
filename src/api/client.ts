import { CMS_URL, ENTITY_SLUG, isLocalDevHost } from "../config";

export type PublicFlow = {
  id: string;
  name: string;
  slug: string;
  featuredImage: string | null;
};

export type BootstrapResponse = {
  entity: {
    name: string;
    slug: string;
    domain: string | null;
    logoUrl: string | null;
    faviconUrl: string | null;
    introText: string | null;
    primaryColor: string | null;
    secondaryColor: string | null;
    accentColor: string | null;
    gtmId: string | null;
    headerScripts: string | null;
    footerScripts: string | null;
    maintenanceMode?: boolean;
  };
  flows: PublicFlow[];
};

export type PublicStepType =
  | "FREE_CHOICE"
  | "PRODUCT_SET"
  | "LOCATIONS"
  | "CATEGORIES"
  | "SELLERS_AGENDA"
  | "CONFIRMATION";

export type PublicStepOption = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  address?: string | null;
};

export type PublicContentBlockButton = {
  label: string;
  url: string;
};

export type PublicContentBlock = {
  id: string;
  title: string;
  text: string;
  buttons: PublicContentBlockButton[];
};

export type PublicFlowStep = {
  id: string;
  type: PublicStepType;
  sortOrder: number;
  title: string | null;
  imageFit?: "contain" | "cover";
  options: PublicStepOption[];
  contentBlocks?: PublicContentBlock[];
  productLinkEnabled?: boolean;
  productLinkTitle?: string | null;
  noProductDescription?: string | null;
};

export type PublicFlowDetailResponse = {
  flow: PublicFlow;
  steps: PublicFlowStep[];
};

async function parseError(response: Response) {
  try {
    const data = (await response.json()) as { error?: string };
    return data.error || response.statusText;
  } catch {
    return response.statusText || "Request failed";
  }
}

function publicBasePath() {
  if (isLocalDevHost(window.location.host)) {
    if (!ENTITY_SLUG) {
      throw new Error(
        "VITE_ENTITY_SLUG ontbreekt. Die is alleen nodig om lokaal te testen.",
      );
    }
    return `/api/public/${encodeURIComponent(ENTITY_SLUG)}`;
  }
  return "/api/public";
}

function publicUrl(path: string) {
  const host = window.location.host;
  const params = new URLSearchParams({ host });
  const withQuery = `${path}?${params}`;
  return import.meta.env.DEV || !CMS_URL
    ? withQuery
    : `${CMS_URL}${withQuery}`;
}

export async function fetchBootstrap(): Promise<BootstrapResponse> {
  const path = `${publicBasePath()}/bootstrap`;
  const response = await fetch(publicUrl(path));
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  return response.json() as Promise<BootstrapResponse>;
}

export async function fetchFlow(
  flowSlug: string,
): Promise<PublicFlowDetailResponse> {
  const path = `${publicBasePath()}/flows/${encodeURIComponent(flowSlug)}`;
  const response = await fetch(publicUrl(path));
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  return response.json() as Promise<PublicFlowDetailResponse>;
}

export type AvailabilitySlot = {
  start: string;
  end: string;
  label: string;
  available: boolean;
};

export type AvailabilitySeller = {
  sellerId: string;
  name: string;
  imageUrl: string | null;
  workSchedule: {
    weekday: string;
    startTime: string;
    endTime: string;
  } | null;
  slots: AvailabilitySlot[];
  availableSlots: string[];
};

export function isSellerAvailableOnDay(seller: AvailabilitySeller) {
  return seller.availableSlots.length > 0;
}

export type AvailabilitySlotsResponse = {
  date: string;
  weekday: string;
  dayStartHour: number;
  location: {
    id: string;
    name: string;
    permalink: string;
    address?: string;
  } | null;
  category: { id: string; name: string; slug: string } | null;
  sellers: AvailabilitySeller[];
};

export async function fetchAvailabilitySlots(input: {
  location?: string | null;
  category?: string | null;
  date: string;
  dayStartHour?: number;
  sellerId?: string | null;
}): Promise<AvailabilitySlotsResponse> {
  const path = `${publicBasePath()}/availability/slots`;
  const response = await fetch(publicUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  return response.json() as Promise<AvailabilitySlotsResponse>;
}

export type NextAvailabilityResponse = {
  sellerId: string;
  date: string;
  slot: { start: string; end: string; label: string } | null;
};

export async function fetchNextAvailability(input: {
  location?: string | null;
  category?: string | null;
  sellerId: string;
  fromDate: string;
  maxDays?: number;
}): Promise<NextAvailabilityResponse> {
  const path = `${publicBasePath()}/availability/next`;
  const response = await fetch(publicUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  return response.json() as Promise<NextAvailabilityResponse>;
}

export type BookingStepResultPayload = {
  index: number;
  type: string;
  name: string;
  slug: string;
};

export type CreateBookingPayload = {
  location?: string | null;
  category?: string | null;
  date: string;
  start: string;
  end: string;
  sellerId: string | null;
  productName?: string | null;
  flowSlug?: string;
  stepResults?: BookingStepResultPayload[];
  privacyAccepted: true;
  recaptchaToken: string;
  customer: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    address?: string;
    currentVehicle?: string;
    extraInfo?: string;
    purchaseType: "particulier" | "zakelijk";
    companyName?: string;
  };
};

export type CreatedBooking = {
  seller: {
    sellerId: string;
    name: string;
    imageUrl: string | null;
  };
  location: {
    id: string;
    name: string;
    permalink: string;
    address: string;
  } | null;
  category: {
    id: string;
    name: string;
    slug: string;
  } | null;
  date: string;
  start: string;
  end: string;
  customerName: string;
  productName: string | null;
  calendarEventId: string;
};

/** Fire-and-forget client-side 404 (ongeldige flow-URL / keuze). */
export function trackNotFound404(message: string) {
  let path: string;
  try {
    path = `${publicBasePath()}/analytics/events`;
  } catch {
    return;
  }

  void fetch(publicUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "NOT_FOUND_404",
      message: message.slice(0, 500),
    }),
  }).catch(() => {
    /* never block the UI */
  });
}

export async function createPublicBooking(
  input: CreateBookingPayload,
): Promise<CreatedBooking> {
  const path = `${publicBasePath()}/bookings`;
  const response = await fetch(publicUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  const data = (await response.json()) as { booking: CreatedBooking };
  return data.booking;
}
