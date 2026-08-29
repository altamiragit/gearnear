import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { apiClient } from "@/lib/api/client";
import type { ApiResponse } from "@/types/api";
import type { AuthResult, Role } from "@/types/auth";

interface OAuthBody {
  provider: "google" | "apple";
  idToken: string;
  requestedRole?: string;
}

export async function POST(request: NextRequest) {
  const body: OAuthBody = await request.json();

  try {
    const result = await apiClient
      .post("auth/oauth", { json: body })
      .json<ApiResponse<AuthResult>>();

    if (!result.success || !result.data) {
      return NextResponse.json({ success: false, error: "OAuth authentication failed" }, { status: 401 });
    }

    // Decode JWT payload (server already verified the signature)
    const payload = JSON.parse(
      Buffer.from(result.data.accessToken.split(".")[1], "base64url").toString()
    ) as { sub: string; email?: string; name?: string; role?: string };

    const session = await getSession();
    session.user = {
      userId: payload.sub,
      email: payload.email ?? "",
      fullName: payload.name ?? "",
      role: (payload.role ?? "renter") as Role,
      accessToken: result.data.accessToken,
      refreshToken: result.data.refreshToken,
      accessTokenExpiresAt: result.data.expiresAt,
    };
    await session.save();

    return NextResponse.json({ success: true, role: session.user.role });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "OAuth authentication failed";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
