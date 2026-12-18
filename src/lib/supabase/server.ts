import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

function getSupabaseEnv() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    ''
  ).trim();
  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  const { url, key } = getSupabaseEnv();
  return Boolean(url && key);
}

/**
 * Cria o cliente Supabase no servidor (App Router Server Components / Route Handlers).
 * Retorna `null` se as variáveis de ambiente do Supabase não estiverem configuradas.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const { url, key } = getSupabaseEnv();
  if (!url || !key) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(
    url,
    key,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Em Server Components somente-leitura, set() pode lançar; ignorar com segurança.
          }
        },
      },
    }
  );
}
