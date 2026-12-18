import type {
  AIDecisionResponse,
  AuthResponse,
  Catalogs,
  CollaborativeMatchingResponse,
  CompanyProfile,
  ContactRequestItem,
  Demand,
  GapDiagnosis,
  IndividualMatchingResponse,
  ObservatorySummary,
  SupplierOpportunity,
  SupplierProfile,
  UserPublic,
} from "@/types";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api/v1";
const TOKEN_KEY = "islay_connect_token";
const GEMINI_KEY_STORAGE = "islay_connect_gemini_key";

export function getStoredGeminiKey(): string {
  return sessionStorage.getItem(GEMINI_KEY_STORAGE) || "";
}

export function setStoredGeminiKey(key: string): void {
  const clean = key.trim();
  if (clean) {
    sessionStorage.setItem(GEMINI_KEY_STORAGE, clean);
  } else {
    sessionStorage.removeItem(GEMINI_KEY_STORAGE);
  }
}

export function getStoredToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Error HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (typeof errBody.detail === "string") {
        message = errBody.detail;
      } else if (Array.isArray(errBody.detail) && errBody.detail[0]?.msg) {
        message = errBody.detail[0].msg;
      }
    } catch {
      // mantener mensaje por defecto
    }
    throw new ApiError(res.status, message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  // Auth & Demo
  register(payload: Record<string, unknown>): Promise<AuthResponse> {
    return request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  login(email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },
  getMe(): Promise<UserPublic> {
    return request<UserPublic>("/auth/me");
  },
  demoLogin(role: "supplier" | "company"): Promise<AuthResponse> {
    return request<AuthResponse>(`/demo/login/${role}`, { method: "POST" });
  },
  loadDemoScenario(): Promise<AuthResponse & { hero_demand_id: number; scenario_title: string }> {
    return request(`/demo/load-scenario`, { method: "POST" });
  },

  // Catalogs
  getCatalogs(): Promise<Catalogs> {
    return request<Catalogs>("/meta/catalogs");
  },

  // Suppliers
  listSuppliers(params?: {
    category?: string;
    district?: string;
    accepts_collaboration?: boolean;
    search?: string;
  }): Promise<SupplierProfile[]> {
    const q = new URLSearchParams();
    if (params?.category) q.set("category", params.category);
    if (params?.district) q.set("district", params.district);
    if (params?.accepts_collaboration !== undefined) {
      q.set("accepts_collaboration", String(params.accepts_collaboration));
    }
    if (params?.search) q.set("search", params.search);
    const qs = q.toString() ? `?${q.toString()}` : "";
    return request<SupplierProfile[]>(`/suppliers${qs}`);
  },
  getMySupplier(): Promise<SupplierProfile> {
    return request<SupplierProfile>("/suppliers/me");
  },
  updateMySupplier(payload: Omit<SupplierProfile, "id" | "user_id" | "verification_status" | "is_demo" | "updated_at" | "readiness_score" | "readiness_label">): Promise<SupplierProfile> {
    return request<SupplierProfile>("/suppliers/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  getMyOpportunities(): Promise<SupplierOpportunity[]> {
    return request<SupplierOpportunity[]>("/suppliers/me/opportunities");
  },

  // Companies & Demands
  getMyCompany(): Promise<CompanyProfile> {
    return request<CompanyProfile>("/companies/me");
  },
  updateMyCompany(payload: Partial<CompanyProfile>): Promise<CompanyProfile> {
    return request<CompanyProfile>("/companies/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  listDemands(params?: {
    category?: string;
    district?: string;
    status?: string;
    company_id?: number;
  }): Promise<Demand[]> {
    const q = new URLSearchParams();
    if (params?.category) q.set("category", params.category);
    if (params?.district) q.set("district", params.district);
    if (params?.status) q.set("status", params.status);
    if (params?.company_id) q.set("company_id", String(params.company_id));
    const qs = q.toString() ? `?${q.toString()}` : "";
    return request<Demand[]>(`/demands${qs}`);
  },
  getDemand(id: number): Promise<Demand> {
    return request<Demand>(`/demands/${id}`);
  },
  createDemand(payload: Record<string, unknown>): Promise<Demand> {
    return request<Demand>("/demands", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateDemand(id: number, payload: Record<string, unknown>): Promise<Demand> {
    return request<Demand>(`/demands/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  // Matching & Gaps
  getIndividualMatching(demandId: number): Promise<IndividualMatchingResponse> {
    return request<IndividualMatchingResponse>(`/demands/${demandId}/matching/individual`);
  },
  getCollaborativeMatching(demandId: number): Promise<CollaborativeMatchingResponse> {
    return request<CollaborativeMatchingResponse>(`/demands/${demandId}/matching/collaborative`);
  },
  getGapDiagnosis(demandId: number, supplierId: number): Promise<GapDiagnosis> {
    return request<GapDiagnosis>(`/demands/${demandId}/gaps/${supplierId}`);
  },

  // Contacts
  listContacts(): Promise<ContactRequestItem[]> {
    return request<ContactRequestItem[]>("/contacts");
  },
  createContacts(payload: {
    demand_id: number;
    request_type: "individual" | "collaborative";
    collaboration_group_code?: string | null;
    message: string;
    items: { supplier_id: number; assigned_quantity: number; proposed_price_pen?: number | null }[];
  }): Promise<ContactRequestItem[]> {
    return request<ContactRequestItem[]>("/contacts", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateContactStatus(
    contactId: number,
    status: string,
    replyMessage?: string
  ): Promise<ContactRequestItem> {
    return request<ContactRequestItem>(`/contacts/${contactId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, reply_message: replyMessage }),
    });
  },
  addContactMessage(contactId: number, text: string): Promise<ContactRequestItem> {
    return request<ContactRequestItem>(`/contacts/${contactId}/messages`, {
      method: "POST",
      body: JSON.stringify({ text }),
    });
  },

  // Observatory
  getObservatorySummary(params?: { district?: string; category?: string }): Promise<ObservatorySummary> {
    const q = new URLSearchParams();
    if (params?.district) q.set("district", params.district);
    if (params?.category) q.set("category", params.category);
    const qs = q.toString() ? `?${q.toString()}` : "";
    return request<ObservatorySummary>(`/observatory/summary${qs}`);
  },

  // AI Decision Copilot (Gemini 3.1 Flash + Local Analytical Fallback)
  getAIStatus(): Promise<{ server_key_configured: boolean; model: string }> {
    return request("/ai/status");
  },
  getAIDecisionAdvice(
    demandId: number,
    payload: { question?: string | null; selected_alternative_rank?: number }
  ): Promise<AIDecisionResponse> {
    const sessionKey = getStoredGeminiKey();
    const extraHeaders: Record<string, string> = {};
    if (sessionKey) {
      extraHeaders["X-Gemini-Api-Key"] = sessionKey;
    }
    return request<AIDecisionResponse>(`/demands/${demandId}/ai-advisor`, {
      method: "POST",
      headers: extraHeaders,
      body: JSON.stringify(payload),
    });
  },
};
