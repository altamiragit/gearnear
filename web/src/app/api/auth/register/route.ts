import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { apiClient } from "@/lib/api/client";
import type { ApiResponse } from "@/types/api";
import type { AuthResult, RegisterRequest, Role } from "@/types/auth";

export async function POST(request: NextRequest) {
  const body: RegisterRequest = await request.json();

  try {
    const result = await apiClient
      .post("auth/register", { json: body })
      .json<ApiResponse<AuthResult>>();

    if (!result.success || !result.data) {
      return NextResponse.json({ error: result.error ?? "Registration failed" }, { status: 400 });
    }

    const payload = JSON.parse(
      Buffer.from(result.data.accessToken.split(".")[1], "base64url").toString()
    ) as { sub: string; email?: string; name?: string; role?: string };

    const session = await getSession();
    session.user = {
      userId: payload.sub,
      email: payload.email ?? body.email,
      fullName: payload.name ?? body.fullName,
      role: body.role as Role,
      accessToken: result.data.accessToken,
      refreshToken: result.data.refreshToken,
      accessTokenExpiresAt: result.data.expiresAt,
    };
    await session.save();

    return NextResponse.json({ success: true, role: session.user.role });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Registration failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
