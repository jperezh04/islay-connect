export type UserRole = "supplier" | "company";

export interface UserPublic {
  id: number;
  email: string;
  role: UserRole;
  full_name: string;
  is_demo: boolean;
  supplier_profile_id: number | null;
  company_profile_id: number | null;
  display_organization: string | null;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserPublic;
}

export interface SupplierProfile {
  id: number;
  user_id: number;
  commercial_name: string;
  legal_name: string | null;
  ruc: string;
  category: string;
  description: string;
  district: string;
  province: string;
  region: string;
  address: string;
  products_services: string[];
  max_capacity: number;
  capacity_unit: string;
  reference_price_pen: number;
  experience_years: number;
  certifications: string[];
  declared_documents: Record<string, boolean | null>;
  availability: "available" | "partial" | "unavailable";
  accepts_collaboration: boolean;
  verification_status: string;
  is_demo: boolean;
  updated_at: string;
  readiness_score: number;
  readiness_label: string;
}

export interface CompanyProfile {
  id: number;
  user_id: number;
  organization_name: string;
  ruc: string | null;
  sector: string;
  description: string;
  district: string;
  region: string;
  default_payment_terms_days: number;
  offers_advance_payment: boolean;
  is_demo: boolean;
  created_at: string;
  closed_operations_count: number;
  reputation_label: string;
  ley_31362_aligned: boolean;
}

export interface Demand {
  id: number;
  company_id: number;
  company_name: string;
  company_sector: string;
  title: string;
  category: string;
  description: string;
  required_quantity: number;
  unit: string;
  district: string;
  province: string;
  region: string;
  reference_budget_pen: number;
  service_date_or_period: string;
  payment_terms_days: number;
  offers_advance_payment: boolean;
  ley_31362_badge: string;
  mandatory_requirements: string[];
  optional_requirements: string[];
  status: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface ScoreFactor {
  factor: string;
  label: string;
  weight: number;
  raw_score: number;
  weighted_points: number;
  detail: string;
}

export interface GapItem {
  criterion: string;
  is_mandatory: boolean;
  status: "passed" | "failed" | "unknown";
  detail: string;
  action: string | null;
}

export interface GapDiagnosis {
  demand_id: number;
  demand_title: string;
  supplier_id: number;
  supplier_name: string;
  passed_count: number;
  failed_count: number;
  unknown_count: number;
  eligible_for_mandatory: boolean;
  covers_individually: boolean;
  can_collaborate: boolean;
  items: GapItem[];
  recommended_actions: string[];
  summary_message: string;
}

export interface IndividualMatchResult {
  supplier_id: number;
  commercial_name: string;
  district: string;
  province: string;
  category: string;
  max_capacity: number;
  capacity_unit: string;
  reference_price_pen: number;
  experience_years: number;
  availability: string;
  accepts_collaboration: boolean;
  verification_status: string;
  is_demo: boolean;
  eligible: boolean;
  covers_individually: boolean;
  individual_score: number;
  breakdown: ScoreFactor[];
  exclusion_reasons: string[];
  gap_diagnosis: GapDiagnosis;
}

export interface IndividualMatchingResponse {
  demand: Demand;
  has_individual_solution: boolean;
  recommend_collaborative: boolean;
  eligible_suppliers: IndividualMatchResult[];
  excluded_suppliers: IndividualMatchResult[];
  formula_note: string;
}

export interface CollaborativeMember {
  supplier_id: number;
  commercial_name: string;
  district: string;
  max_capacity: number;
  assigned_quantity: number;
  contribution_pct: number;
  reference_price_pen: number;
  individual_score: number;
  group_fit_score: number;
  verification_status: string;
  is_demo: boolean;
  breakdown: ScoreFactor[];
}

export interface CollaborativeGroupOption {
  rank: number;
  group_code: string;
  group_size: number;
  combined_capacity: number;
  required_quantity: number;
  unit: string;
  surplus: number;
  coverage_pct: number;
  weighted_group_score: number;
  estimated_daily_cost_pen: number;
  members: CollaborativeMember[];
}

export interface CollaborativeMatchingResponse {
  demand: Demand;
  viable: boolean;
  alternatives: CollaborativeGroupOption[];
  eligible_pool_count: number;
  eligible_total_capacity: number;
  capacity_gap: number;
  blocking_reason: string | null;
  excluded_count: number;
  excluded_summary: string[];
  is_binding_contract: boolean;
  disclaimer: string;
}

export interface ContactMessage {
  sender_role: string;
  sender_name: string;
  text: string;
  timestamp: string;
}

export interface ContactRequestItem {
  id: number;
  demand_id: number;
  demand_title: string;
  demand_unit: string;
  demand_payment_terms_days: number;
  demand_offers_advance: boolean;
  company_id: number;
  company_name: string;
  supplier_id: number;
  supplier_name: string;
  supplier_district: string;
  request_type: "individual" | "collaborative";
  collaboration_group_code: string | null;
  assigned_quantity: number;
  unit: string;
  message: string;
  proposed_price_pen: number | null;
  status: "Pendiente" | "En negociación" | "Aceptada" | "Rechazada";
  messages: ContactMessage[];
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface ObservatorySummary {
  filters: { district: string | null; category: string | null };
  total_suppliers: number;
  total_companies: number;
  total_demands: number;
  demands_individual_covered: number;
  demands_collaborative_covered: number;
  demands_uncovered: number;
  demands_with_active_contacts: number;
  suppliers_accepting_collaboration_pct: number;
  by_category: { category: string; suppliers: number; demands: number }[];
  by_district: { district: string; suppliers: number; demands: number }[];
  top_demand_categories: { category: string; suppliers: number; demands: number }[];
  low_supply_categories: { category: string; suppliers: number; demands: number }[];
  frequent_requirement_gaps: { requirement: string; affected_evaluations: number }[];
  registered_capacities: {
    category: string;
    unit: string;
    total_capacity: number;
    suppliers_count: number;
  }[];
  contains_demo_data: boolean;
  disclaimer: string;
}

export interface Catalogs {
  categories: string[];
  districts: string[];
  demand_statuses: string[];
  contact_statuses: string[];
  common_requirements: string[];
}

export interface SupplierOpportunity {
  demand: Demand;
  evaluation: IndividualMatchResult;
}

export interface AIDecisionResponse {
  demand_id: number;
  engine_mode: "gemini_live" | "local_analytical";
  model_label: string;
  recommended_strategy: "individual" | "collaborative" | "close_gaps";
  headline: string;
  executive_summary: string;
  key_reasons: string[];
  risk_to_watch: string;
  recommended_next_step: string;
  direct_answer: string | null;
  suggested_questions: string[];
}

