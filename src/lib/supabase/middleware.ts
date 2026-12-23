import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

interface UpdateSessionOptions {
  /** Also look up the user's role. Used to redirect away from auth pages. */
  includeRole?: boolean;
}

/**
 * Refreshes the Supabase auth cookie on every request and returns the current
 * user together with the response that must be returned to the browser.
 */
export async function updateSession(
  request: NextRequest,
  options: UpdateSessionOptions = {}
) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return { response, user: null, role: null };
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let role: string | null = null;

    if (user && options.includeRole) {
      const { data } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      role = (data?.role as string | null) ?? null;
    }

    return { response, user, role };
  } catch {
    return { response, user: null, role: null };
  }
}
