// ElevenLabs text-to-speech proxy. The API key lives only in the server
// environment (ELEVENLABS_API_KEY); it is never sent to or bundled for the browser.

const DEFAULT_VOICE = 'JBFqnCBsd6RMkjVDRZzb';
const MODEL = 'eleven_flash_v2_5';
const MAX_CHARS = 2500;

const reply = (status, message) =>
  new Response(JSON.stringify({ error: message }), { status, headers: { 'Content-Type': 'application/json' } });

export default async (req) => {
  if (req.method !== 'POST') return reply(405, 'Use POST.');

  // Same-origin only, so other sites can't spend your ElevenLabs credits through this endpoint.
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(req.url).host) return reply(403, 'Forbidden.');

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return reply(503, 'Voice narration is not configured.');

  let text;
  try {
    ({ text } = await req.json());
  } catch {
    return reply(400, 'Invalid JSON.');
  }
  if (typeof text !== 'string' || !text.trim()) return reply(400, 'Text is required.');
  if (text.length > MAX_CHARS) return reply(400, `Text must be ${MAX_CHARS} characters or fewer.`);

  const voice = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE;
  let upstream;
  try {
    upstream = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text, model_id: MODEL }),
        signal: AbortSignal.timeout(20000),
      },
    );
  } catch {
    return reply(504, 'The voice service did not respond.');
  }
  if (!upstream.ok) return reply(upstream.status === 429 ? 429 : 502, 'The voice service is unavailable.');

  return new Response(upstream.body, {
    headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' },
  });
};
