export const HEALTH_PATH = "/health";
export const API_V1_PING_PATH = "/api/v1/ping";

export function normalizeApiBaseUrl(baseUrl: string) {
	let end = baseUrl.length;
	while (end > 0 && baseUrl[end - 1] === "/") end--;
	return baseUrl.slice(0, end);
}

export function joinApiUrl(baseUrl: string, path: string) {
	const normalizedBaseUrl = normalizeApiBaseUrl(baseUrl);
	const normalizedPath = path.startsWith("/") ? path : `/${path}`;

	return `${normalizedBaseUrl}${normalizedPath}`;
}

export function getHealthUrl(baseUrl: string) {
	return joinApiUrl(baseUrl, HEALTH_PATH);
}

export function getPingUrl(baseUrl: string) {
	return joinApiUrl(baseUrl, API_V1_PING_PATH);
}
