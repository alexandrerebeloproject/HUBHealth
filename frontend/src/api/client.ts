export * from "../lib/store";

export async function testOllama(url: string): Promise<string[]> {
  const r = await fetch(url.replace(/\/$/, "") + "/api/tags");
  if (!r.ok) throw new Error(String(r.status));
  const j = await r.json();
  return (j.models ?? []).map((m: { name: string }) => m.name);
}
