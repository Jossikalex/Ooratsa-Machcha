import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { roleHome } from "@/lib/roles";
import type { Role } from "@/lib/types";

const AUTH_PAGES = ["/login", "/register", "/staff"];

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function redirectWithCookies(
  request: NextRequest,
  response: NextResponse,
  pathname: string
) {
  const redirect = NextResponse.redirect(new URL(pathname, request.url));
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isAuthPage = matches(pathname, AUTH_PAGES);

  // Cart and checkout are public (guest checkout). A guest tracking link is
  // also allowed through; the page verifies the token itself.
  const protectedPrefixes: string[] = [
    "/orders",
    "/account",
    "/complaints",
    "/admin",
    "/manager",
  ];
  const isGuestOrderView =
    pathname.startsWith("/orders/") &&
    !!request.nextUrl.searchParams.get("token");

  // Role is only needed on the login/register pages, so avoid the extra query
  // on every other request.
  const { response, user, role } = await updateSession(request, {
    includeRole: isAuthPage,
  });

  if (
    !user &&
    matches(pathname, protectedPrefixes) &&
    !isGuestOrderView
  ) {
    return redirectWithCookies(request, response, "/login");
  }

  if (user && isAuthPage) {
    return redirectWithCookies(
      request,
      response,
      roleHome((role as Role | null) ?? null)
    );
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
