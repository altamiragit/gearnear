import ky from "ky";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5045";

export function createApiClient(accessToken?: string) {
  return ky.create({
    prefixUrl: `${API_BASE}/api/v1`,
    headers: {
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    retry: 0,
    hooks: {
      afterResponse: [
        async (_request, _options, response) => {
          if (!response.ok) {
            const body = await response.json().catch(() => ({}));
            throw new ApiError(response.status, (body as { error?: string })?.error ?? "Request failed");
          }
        },
      ],
    },
  });
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

// Server-side client (no token — used in Route Handlers)
export const apiClient = createApiClient();
