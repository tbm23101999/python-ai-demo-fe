import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { AUTH_COOKIE_NAME, getTokenMaxAge } from "@/lib/auth";

export async function POST(request: Request) {
  const { email, password } = await request.json();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/auth/login`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    },
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      detail: "Login failed",
    }));

    return NextResponse.json(error, { status: response.status });
  }

  const data = await response.json();
  const token = data.access_token as string | undefined;

  if (!token) {
    return NextResponse.json(
      { detail: "Missing access token" },
      { status: 500 },
    );
  }

  const cookieStore = await cookies();

  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: getTokenMaxAge(token),
  });

  return NextResponse.json({ success: true });
}
