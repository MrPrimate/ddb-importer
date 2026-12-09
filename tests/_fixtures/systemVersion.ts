// Runs a test body with game.system.version set and a real foundry.utils.isNewerVersion (the shared
// foundry mock's always answers false), restoring both afterwards. An undefined version clears
// game.system, as before Foundry has loaded the system.

function isNewerVersion(a: string, b: string): boolean {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) return diff > 0;
  }
  return false;
}

/** Sets the version and comparator, returning the function that puts the previous ones back. */
function applySystemVersion(version: string | undefined): () => void {
  const game = (globalThis as any).game;
  const previous = game?.system;
  const utils = (globalThis as any).foundry.utils;
  const mockIsNewerVersion = utils.isNewerVersion;
  (globalThis as any).game = { ...(game ?? {}), system: version ? { ...(previous ?? {}), version } : undefined };
  utils.isNewerVersion = isNewerVersion;
  return () => {
    (globalThis as any).game = game;
    utils.isNewerVersion = mockIsNewerVersion;
  };
}

export function withSystemVersion(version: string | undefined, run: () => void): void {
  const restore = applySystemVersion(version);
  try {
    run();
  } finally {
    restore();
  }
}

/** The async form of withSystemVersion, for a body that awaits (a whole character replay). */
export async function withSystemVersionAsync<T>(version: string | undefined, run: () => Promise<T>): Promise<T> {
  const restore = applySystemVersion(version);
  try {
    return await run();
  } finally {
    restore();
  }
}
