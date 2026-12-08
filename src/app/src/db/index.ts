import { createClient } from "@supabase/supabase-js";
import type { Database } from "../types/supabase.js";
const supabaseKey = process.env.SUPABASE_SECRET_KEY;
const url = process.env.SUPABASE_URL;
if (!supabaseKey || !url) throw new Error("No database creds found");
export const db = createClient<Database>(url, supabaseKey);
