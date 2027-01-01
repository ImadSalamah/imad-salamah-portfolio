import { getDb } from "@/db";
import { messages } from "@/db/schema";

const maxBytes = 24576;
function reply(status: number, error?: string) {
  return Response.json(error ? { error } : { ok: true }, {
    status, headers: { "Cache-Control": "no-store" }
  });
}
const str = (value: unknown) => typeof value === "string" ? value.trim() : "";

// Only accept same-site writes. There is deliberately no public read endpoint.
export async function POST(request: Request, onSaved?:(id:string)=>void) {
  if (request.headers.get("Sec-Fetch-Site") === "cross-site")
    return reply(403, "Please send your message from the portfolio.");
  if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json")
    return reply(415, "This form needs JSON.");
  if (Number(request.headers.get("Content-Length")) > maxBytes)
    return reply(413, "Please shorten your message.");

  let body;
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply(400, "The message is empty.");
    const decoder = new TextDecoder();
    let json = "", received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > maxBytes) {
        await reader.cancel();
        return reply(413, "Please shorten your message.");
      }
      json += decoder.decode(value, {stream: true});
    }
    body = JSON.parse(json + decoder.decode());
  } catch {
    return reply(400, "Please check the form and try again.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || str(body.website))
    return reply(400, "Please check the form and try again.");
  const name = str(body.name), email = str(body.email), message = str(body.message);
  if (!name || name.length > 100 || /[\u0000-\u001f]/.test(name))
    return reply(422, "Please enter your name.");
  if (email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email))
    return reply(422, "Please enter a valid email address.");
  if (!message || message.length > 3000 || message.includes("\0"))
    return reply(422, "Please enter a message of up to 3,000 characters.");
  const id = str(body.id);
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))
    return reply(400, "Please reload the form and try again.");

  try {
    // Retries for a timed-out submission reuse its UUID.
    const saved=await getDb().insert(messages).values({id, name, email, message})
      .onConflictDoNothing().returning({id:messages.id});
    if(saved.length && typeof onSaved==='function')onSaved(id);
    return reply(201);
  } catch {
    return reply(503, "I couldn’t save your message. Please try again or email me directly.");
  }
}
