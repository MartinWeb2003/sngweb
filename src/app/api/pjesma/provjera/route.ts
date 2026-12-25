import { checkUnfinishedSometimes } from "@/lib/autosong";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Safety check for songs nobody is watching any more (lib/autosong checkUnfinished). Called once a day by Vercel
 * (vercel.json) and, when supabase/009_provjera.sql is set up, every two minutes by Supabase. Open to anyone on purpose:
 * it takes no input, tells nothing, and runs at most once a minute.
 */
export async function GET() {
  await checkUnfinishedSometimes();
  return Response.json({ ok: true });
}
