// The deployed voice endpoint on Vercel. Locally, vite.config.js serves the same path.
import { synthesize } from '../scripts/tts.mjs';

export function GET() {
  return Response.json({ ready: Boolean(process.env.GEMINI_API_KEY) }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  try {
    const wav = await synthesize(process.env.GEMINI_API_KEY, body?.text);
    return new Response(wav, { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Voice failed:', error.status || '', error.message);
    const message = error.status === 503 ? 'Voice is not configured' : 'Could not generate speech';
    return Response.json({ error: message }, { status: error.status || 502 });
  }
}
