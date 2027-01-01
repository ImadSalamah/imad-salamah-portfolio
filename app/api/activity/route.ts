import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { activity } from "@/db/schema";

import {skillNames, isProjectKey, isSkillKey} from "../../content";
const known = new Set(["page", "clinic", "retail", "nursery", "cv-download", ...Object.keys(skillNames).map(name=>"skill-"+name)]);
const empty = (status:number) => new Response(null, {status, headers:{"Cache-Control":"no-store"}});

export async function POST(request:Request,verifiedProject=false) {
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin") return empty(403);
  if (request.headers.get("DNT")==="1" || request.headers.get("Sec-GPC")==="1") return empty(204);
  const event = request.headers.get("X-Portfolio-Event") || "";
  if (!known.has(event) && !(verifiedProject===true && (isProjectKey(event) || (event.startsWith('skill-')&&isSkillKey(event.slice(6)))))) return empty(400);
  try {
    const day = new Date().toISOString().slice(0,10);
    await getDb().insert(activity).values({ day, event, total:1 })
      .onConflictDoUpdate({target:[activity.day,activity.event], set:{total:sql.raw("total + 1")}});
    return empty(204);
  } catch {
    return empty(503);
  }
}
