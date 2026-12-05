import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { ClientInput } from "./schemas";

type TypedSupabase = SupabaseClient<Database>;

export async function listClients(
  supabase: TypedSupabase,
  workspaceId: string,
  searchQuery?: string
) {
  let query = supabase
    .from("clients")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  const trimmed = searchQuery?.trim();
  if (trimmed) {
    const safe = trimmed.replace(/[%_]/g, "");
    query = query.or(
      `business_name.ilike.%${safe}%,contact_name.ilike.%${safe}%,email.ilike.%${safe}%`
    );
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load clients: ${error.message}`);
  }
  return data ?? [];
}

export async function getClientDetail(
  supabase: TypedSupabase,
  workspaceId: string,
  clientId: string
) {
  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("id", clientId)
    .maybeSingle();

  if (clientError) {
    throw new Error(`Failed to load client: ${clientError.message}`);
  }
  if (!client) {
    return null;
  }

  const [{ data: projects }, { data: submissions }] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("client_id", clientId)
      .order("created_at", { ascending: false }),
    supabase
      .from("submissions")
      .select(
        "id, project_id, submission_reference, status, submitted_at, projects(name)"
      )
      .eq("workspace_id", workspaceId)
      .eq("client_id", clientId)
      .order("submitted_at", { ascending: false }),
  ]);

  return {
    client,
    projects: projects ?? [],
    submissions: submissions ?? [],
  };
}

export async function createClientRecord(
  supabase: TypedSupabase,
  workspaceId: string,
  input: ClientInput
) {
  const { data, error } = await supabase
    .from("clients")
    .insert({
      workspace_id: workspaceId,
      business_name: input.business_name,
      business_category: input.business_category,
      contact_name: input.contact_name,
      email: input.email,
      phone: input.phone || null,
      website_url: input.website_url || null,
      location: input.location || null,
      notes: input.notes || null,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to create client: ${error.message}`);
  }
  return data;
}

export async function updateClientRecord(
  supabase: TypedSupabase,
  workspaceId: string,
  clientId: string,
  input: ClientInput
) {
  const { data, error } = await supabase
    .from("clients")
    .update({
      business_name: input.business_name,
      business_category: input.business_category,
      contact_name: input.contact_name,
      email: input.email,
      phone: input.phone || null,
      website_url: input.website_url || null,
      location: input.location || null,
      notes: input.notes || null,
    })
    .eq("workspace_id", workspaceId)
    .eq("id", clientId)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to update client: ${error.message}`);
  }
  return data;
}
