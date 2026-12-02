// Centralized API client for the NEXORA FastAPI backend

const RAW_BASE_URL =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    import.meta.env.VITE_API_BASE_URL) ||
  'http://127.0.0.1:8000';

export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');
const API_V1 = `${API_BASE_URL}/api/v1`;

export class ApiError extends Error {
  constructor(message, status = 0, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs || 8000);

  try {
    const response = await fetch(`${API_V1}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
      ...options,
    });

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? await response.json()
      : null;

    if (!response.ok) {
      let detail = `Request failed with status ${response.status}.`;
      if (data && typeof data.detail === 'string') {
        detail = data.detail;
      } else if (data && Array.isArray(data.detail) && data.detail[0]?.msg) {
        detail = data.detail[0].msg;
      }
      throw new ApiError(detail, response.status, false);
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err.name === 'AbortError') {
      throw new ApiError('Backend request timed out.', 0, true);
    }
    throw new ApiError(
      'Unable to reach the NEXORA backend API.',
      0,
      true
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export function submitContactInquiry(payload) {
  return request('/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchAirOverview() {
  return request('/air/overview');
}

export function fetchAirHotspots(includeDemo = true) {
  return request(`/analytics/hotspots?include_demo=${includeDemo}`);
}

export function fetchAirComparison(includeDemo = true) {
  return request(`/analytics/compare?include_demo=${includeDemo}`);
}

export function fetchAirSummary(locationId, includeDemo = true) {
  const params = new URLSearchParams({ include_demo: String(includeDemo) });
  if (locationId) params.set('location_id', String(locationId));
  return request(`/analytics/summary?${params.toString()}`);
}

export function fetchAirTrends(locationId, granularity = 'hourly', includeDemo = true) {
  const params = new URLSearchParams({
    granularity,
    include_demo: String(includeDemo),
  });
  if (locationId) params.set('location_id', String(locationId));
  return request(`/analytics/trends?${params.toString()}`);
}

export function fetchAirAnomalies(locationId, includeDemo = true) {
  const params = new URLSearchParams({ include_demo: String(includeDemo) });
  if (locationId) params.set('location_id', String(locationId));
  return request(`/analytics/anomalies?${params.toString()}`);
}
