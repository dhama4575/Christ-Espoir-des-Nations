import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Route réservée au super administrateur. Elle utilise la clé secrète du serveur,
// qui n'est JAMAIS envoyée au navigateur.
export const dynamic = "force-dynamic";

const ROLES = ["church_admin", "pastor", "secretary", "international", "regional", "member"] as const;
type Role = (typeof ROLES)[number];
const NEEDS_CHURCH: Role[] = ["church_admin", "pastor"];

const fail = (status: number, message: string) => NextResponse.json({ error: message }, { status });

function adminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("config");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function requireSuperAdmin(req: Request): Promise<{ admin: SupabaseClient; userId: string } | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const admin = adminClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: roles } = await admin
    .from("user_roles").select("role").eq("user_id", data.user.id).eq("role", "super_admin");
  if (!roles || roles.length === 0) return null;
  return { admin, userId: data.user.id };
}

async function context(req: Request) {
  try {
    const ctx = await requireSuperAdmin(req);
    return ctx ? { ctx } : { error: fail(403, "Accès refusé.") };
  } catch {
    return { error: fail(500, "La clé secrète du serveur n'est pas configurée.") };
  }
}

export async function GET(req: Request) {
  const c = await context(req);
  if (!c.ctx) return c.error;
  const { admin } = c.ctx;
  const [users, roles, profiles, churches] = await Promise.all([
    admin.auth.admin.listUsers({ page: 1, perPage: 200 }),
    admin.from("user_roles").select("user_id,role,church_id"),
    admin.from("profiles").select("id,first_name,last_name,is_active"),
    admin.from("churches").select("id,name"),
  ]);
  if (users.error) return fail(500, "Impossible de lire les comptes.");
  const churchName = new Map<string, string>((churches.data ?? []).map((x: { id: string; name: string }) => [x.id, x.name]));
  const list = users.data.users.map((u) => {
    const p = (profiles.data ?? []).find((x: { id: string }) => x.id === u.id) as
      | { first_name: string | null; last_name: string | null; is_active: boolean | null } | undefined;
    const rs = (roles.data ?? [])
      .filter((r: { user_id: string }) => r.user_id === u.id)
      .map((r: { role: string; church_id: string | null }) => ({
        role: r.role, church: r.church_id ? churchName.get(r.church_id) ?? null : null,
      }));
    return {
      id: u.id, email: u.email ?? "",
      name: [p?.first_name, p?.last_name].filter(Boolean).join(" "),
      roles: rs, active: p?.is_active !== false,
    };
  });
  return NextResponse.json({ users: list });
}

export async function POST(req: Request) {
  const c = await context(req);
  if (!c.ctx) return c.error;
  const { admin, userId } = c.ctx;
  let body: Record<string, unknown>;
  try { body = (await req.json()) as Record<string, unknown>; } catch { return fail(400, "Demande invalide."); }

  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const role = String(body.role ?? "") as Role;
  const churchId = body.church_id ? String(body.church_id) : null;
  const firstName = String(body.first_name ?? "").trim();
  const lastName = String(body.last_name ?? "").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, "Adresse e-mail invalide.");
  if (password.length < 10) return fail(400, "Le mot de passe doit avoir au moins 10 caractères.");
  if (!ROLES.includes(role)) return fail(400, "Rôle invalide.");
  if (NEEDS_CHURCH.includes(role) && !churchId) return fail(400, "Choisissez une église pour ce rôle.");

  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error || !created.data.user) return fail(400, "Impossible de créer ce compte (e-mail déjà utilisé ?).");
  const uid = created.data.user.id;
  const roleChurch = NEEDS_CHURCH.includes(role) ? churchId : null;

  const p = await admin.from("profiles").insert({
    id: uid, first_name: firstName || null, last_name: lastName || null, church_id: roleChurch,
  });
  const r = p.error ? null : await admin.from("user_roles").insert({ user_id: uid, role, church_id: roleChurch });
  if (p.error || (r && r.error)) {
    await admin.auth.admin.deleteUser(uid);
    return fail(500, "Le compte n'a pas pu être enregistré.");
  }
  await admin.from("audit_log").insert({
    actor_id: userId, action: "CREATE_USER", table_name: "user_roles", record_id: uid,
    church_id: roleChurch, details: { email, role },
  });
  return NextResponse.json({ ok: true, id: uid });
}

export async function PATCH(req: Request) {
  const c = await context(req);
  if (!c.ctx) return c.error;
  const { admin, userId } = c.ctx;
  let body: Record<string, unknown>;
  try { body = (await req.json()) as Record<string, unknown>; } catch { return fail(400, "Demande invalide."); }
  const target = String(body.user_id ?? "");
  const active = body.active === true;
  if (!target) return fail(400, "Compte inconnu.");
  if (target === userId) return fail(400, "Vous ne pouvez pas désactiver votre propre compte.");

  const up = await admin.from("profiles").update({ is_active: active }).eq("id", target);
  const ban = await admin.auth.admin.updateUserById(target, { ban_duration: active ? "none" : "876000h" });
  if (up.error || ban.error) return fail(500, "La modification n'a pas pu être faite.");
  await admin.from("audit_log").insert({
    actor_id: userId, action: active ? "ACTIVATE_USER" : "DEACTIVATE_USER",
    table_name: "profiles", record_id: target, details: {},
  });
  return NextResponse.json({ ok: true });
}
