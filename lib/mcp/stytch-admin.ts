import * as stytch from "stytch";
import { getStytchProjectDomain } from "@/lib/mcp/config";

let client: stytch.Client | null = null;

export function getStytchAdminClient(): stytch.Client {
  if (client) return client;
  const projectId = process.env.STYTCH_PROJECT_ID?.trim();
  const secret = process.env.STYTCH_SECRET?.trim();
  const customBase = getStytchProjectDomain();
  if (!projectId || !secret) {
    throw new Error("STYTCH_PROJECT_ID and STYTCH_SECRET must be set");
  }
  client = new stytch.Client({
    project_id: projectId,
    secret,
    ...(customBase ? { custom_base_url: customBase } : {}),
  });
  return client;
}

export async function findStytchUserIdByEmail(
  email: string
): Promise<string | null> {
  const res = await getStytchAdminClient().users.search({
    query: {
      operator: "AND",
      operands: [
        {
          filter_name: "email_address",
          filter_value: [email.trim().toLowerCase()],
        },
      ],
    },
    limit: 1,
  });
  return res.results[0]?.user_id ?? null;
}