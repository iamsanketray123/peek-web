import { COUNTRIES } from "./format";

export const STOREFRONT_COOKIE = "peek_storefront";
export const DEFAULT_STOREFRONT = "us";

const VALID_COUNTRY_CODES = new Set(COUNTRIES.map((c) => c.code.toLowerCase()));

export function normalizeStorefront(code?: string | null): string {
  const clean = (code ?? "").trim().toLowerCase();
  return VALID_COUNTRY_CODES.has(clean) ? clean : DEFAULT_STOREFRONT;
}

export function getCountryInfo(code: string): { code: string; name: string; flag: string } {
  const norm = normalizeStorefront(code);
  return COUNTRIES.find((c) => c.code === norm) ?? COUNTRIES[0];
}
