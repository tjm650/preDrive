import {
  SupabaseAdapter,
  type SupabaseMutationClient,
  type SupabaseReadClient,
  type SupabaseRpcClient,
} from "@predrive/shared/supabase";
import { mobileSupabase } from "./supabase/client";
import { mobileSupabaseRuntime } from "./supabase/runtime";

/**
 * The mobile app and web app use the same typed API contract and adapter.
 * The client passed here is always the signed-in user's publishable-key
 * client. Database RLS remains the authorization boundary.
 */
const dataClient = mobileSupabase as unknown as
  | (SupabaseReadClient & SupabaseRpcClient & SupabaseMutationClient)
  | null;

export const mobilePreDriveApi =
  mobileSupabase && mobileSupabaseRuntime && dataClient
    ? new SupabaseAdapter({
        runtime: mobileSupabaseRuntime,
        readClient: dataClient,
        rpcClient: dataClient,
        mutationClient: dataClient,
      })
    : null;
