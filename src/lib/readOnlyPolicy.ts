/**
 * Shared fail-closed read-only & HTTP Parameter Pollution (HPP) guard.
 * Used identically by both the Cloudflare Worker backend and the browser frontend.
 */

export const MAX_QUERY_PARAMS = 128;
export const MAX_QUERY_BYTES = 4096;

export type ReadOnlyReason =
  | 'mode'
  | 'flag'
  | 'header'
  | 'referer'
  | 'too-many-params'
  | 'query-too-long'
  | 'malformed-query'
  | 'hpp';

export interface ReadOnlyDecision {
  readOnly: boolean;
  reason: ReadOnlyReason | null;
}

const RO_MODE_VALUES = new Set(['ro', 'readonly', 'read-only', 'read_only', 'immutable']);
const RO_FLAG_KEYS = new Set(['readonly', 'read_only', 'read-only', 'immutable', 'ro']);
const TRUTHY_VALUES = new Set(['', '1', 'true', 'yes', 'on', 'ro', 'readonly', 'read-only', 'read_only', 'immutable']);
const POLICY_KEYS = new Set(['mode', ...RO_FLAG_KEYS]);
const utf8Encoder = new TextEncoder();

function safeDecode(raw: string): string | null {
  try {
    return decodeURIComponent(raw.replace(/\+/g, ' '));
  } catch {
    return null;
  }
}

/**
 * Evaluates a query string (with or without leading `?`) under strict fail-closed rules:
 * - Splits on BOTH `&` and `;`
 * - Case-insensitive keys and values (`?mode=ro`, `?MODE=ro`, `?mode=write&MODE=ro`, `?readonly=1`, `?IMMUTABLE=1`)
 * - Query byte length > 4096B -> fail-closed read-only
 * - Total query parameter tokens > 128 -> fail-closed read-only
 * - Malformed percent-encoding -> fail-closed read-only
 * - Duplicate conflicting policy keys (HPP) -> fail-closed read-only
 */
export function evaluateReadOnlyQuery(search: string): ReadOnlyDecision {
  const raw = search.startsWith('?') ? search.slice(1) : search;
  if (!raw) return { readOnly: false, reason: null };

  if (raw.length > MAX_QUERY_BYTES || utf8Encoder.encode(raw).byteLength > MAX_QUERY_BYTES) {
    return { readOnly: true, reason: 'query-too-long' };
  }

  const tokens = raw.split(/[&;]/);
  if (tokens.length > MAX_QUERY_PARAMS) {
    return { readOnly: true, reason: 'too-many-params' };
  }

  const seenPolicy = new Map<string, string>();
  let hppConflict = false;

  for (const token of tokens) {
    if (!token) continue;
    const eq = token.indexOf('=');
    const rawKey = eq >= 0 ? token.slice(0, eq) : token;
    const rawVal = eq >= 0 ? token.slice(eq + 1) : '';

    const decKey = safeDecode(rawKey);
    const decVal = safeDecode(rawVal);
    if (decKey === null || decVal === null) {
      return { readOnly: true, reason: 'malformed-query' };
    }

    const key = decKey.trim().toLowerCase();
    const val = decVal.trim().toLowerCase();

    if (key === 'mode' && RO_MODE_VALUES.has(val)) {
      return { readOnly: true, reason: 'mode' };
    }
    if (RO_FLAG_KEYS.has(key) && TRUTHY_VALUES.has(val)) {
      return { readOnly: true, reason: 'flag' };
    }
    if (POLICY_KEYS.has(key)) {
      const prev = seenPolicy.get(key);
      if (prev !== undefined && prev !== val) {
        hppConflict = true;
      } else {
        seenPolicy.set(key, val);
      }
    }
  }

  if (hppConflict) {
    return { readOnly: true, reason: 'hpp' };
  }

  return { readOnly: false, reason: null };
}

/** Evaluates read-only HTTP request headers (`X-Read-Only`, `X-ReadOnly`, `X-Mode`, `X-Immutable`). */
export function evaluateReadOnlyHeaders(headers: Headers): ReadOnlyDecision {
  for (const name of ['x-read-only', 'x-readonly', 'x-immutable']) {
    const raw = headers.get(name);
    if (raw === null) continue;
    const val = raw.trim().toLowerCase();
    if (TRUTHY_VALUES.has(val)) {
      return { readOnly: true, reason: 'header' };
    }
  }
  const modeHeader = headers.get('x-mode');
  if (modeHeader !== null) {
    const val = modeHeader.trim().toLowerCase();
    if (RO_MODE_VALUES.has(val)) {
      return { readOnly: true, reason: 'header' };
    }
  }
  return { readOnly: false, reason: null };
}

/** Evaluates full Request (URL query + headers + optional Referer query) under fail-closed rules. */
export function evaluateReadOnlyRequest(request: Request, parsedUrl?: URL): ReadOnlyDecision {
  const url = parsedUrl ?? new URL(request.url);
  const fromQuery = evaluateReadOnlyQuery(url.search);
  if (fromQuery.readOnly) return fromQuery;

  const fromHeaders = evaluateReadOnlyHeaders(request.headers);
  if (fromHeaders.readOnly) return fromHeaders;

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      const refUrl = new URL(referer);
      if (refUrl.origin === url.origin) {
        const fromRef = evaluateReadOnlyQuery(refUrl.search);
        if (fromRef.readOnly) {
          return { readOnly: true, reason: 'referer' };
        }
      }
    } catch {
      // Ignore malformed Referer headers on normal requests
    }
  }

  return { readOnly: false, reason: null };
}

export function isWriteMethod(method: string): boolean {
  const m = method.toUpperCase();
  return m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS';
}
