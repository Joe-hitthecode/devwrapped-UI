import { ApiError, fetchNarration, fetchProfile, type GitHubProfile } from './devwrapped-api';
import { drawRandomUser } from './gameApi';

async function randomHandle(signal: AbortSignal) {
  // DevRoulette can intentionally draw a nonexistent account.
  for (let attempt = 0; attempt < 5; attempt++) {
    signal.throwIfAborted();
    const draw = await drawRandomUser(signal);
    if (draw.kind === 'profile') return draw.profile.username;
    if (draw.kind === 'error') throw new ApiError(draw.status, draw.message);
  }
  throw new ApiError(0, 'No valid profile this time. Try another draw.');
}

// Called once per user action, never from a profile-dependent render effect.
export async function loadWrap(
  username: string | null,
  signal: AbortSignal,
  show: (profile: GitHubProfile) => void,
) {
  const handle = username ?? await randomHandle(signal);
  const profile = await fetchProfile(handle, AbortSignal.any([signal, AbortSignal.timeout(60000)]));
  if (signal.aborted) return;
  show(profile);
  if (profile.aiGenerated !== false) return;

  try {
    const { aiGenerated, persona, personaLine, roasts, quest } = await fetchNarration(
      profile.handle, AbortSignal.any([signal, AbortSignal.timeout(30000)]),
    );
    const fields = [persona, personaLine, roasts?.gentle, roasts?.honest, roasts?.savage, quest];
    if (signal.aborted || !aiGenerated || !fields.every((v) => typeof v === 'string' && v.trim())) return;
    show({ ...profile, aiGenerated, persona, personaLine, roasts, quest });
  } catch {
    // Keep the original, already visible narration on timeout or failure.
  }
}
