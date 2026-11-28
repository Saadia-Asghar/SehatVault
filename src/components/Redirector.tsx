"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/client";

export default function RedirectIfSignedIn() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    supabase().auth.getSession().then(({ data }) => {
      if (active && data.session) router.replace("/dashboard");
    });
    return () => {
      active = false;
    };
  }, [router]);

  return null;
}
