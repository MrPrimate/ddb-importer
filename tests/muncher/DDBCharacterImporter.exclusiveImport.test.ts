import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DDBCharacterImporter from "../../src/muncher/DDBCharacterImporter";

function makeActor(id: string | null = "actorIdIIIIIIIII") {
  return { id, name: "Test Actor" } as unknown as TImporterActor;
}

// an import that only finishes when the test says so
function deferredImport() {
  let finish!: (value: boolean) => void;
  let fail!: (error: Error) => void;
  const promise = new Promise<boolean>((resolve, reject) => {
    finish = resolve;
    fail = reject;
  });
  return { run: vi.fn(() => promise), finish, fail };
}

describe("DDBCharacterImporter.runExclusiveImport", () => {
  const originalUi = (globalThis as any).ui;
  beforeEach(() => {
    (globalThis as any).ui = { notifications: { warn: vi.fn() } };
    DDBCharacterImporter.RUNNING_IMPORTS.clear();
  });
  afterEach(() => {
    (globalThis as any).ui = originalUi;
    DDBCharacterImporter.RUNNING_IMPORTS.clear();
  });

  it("refuses a second import of an actor while the first runs, and allows one after", async () => {
    const actor = makeActor();
    const first = deferredImport();
    const firstResult = DDBCharacterImporter.runExclusiveImport(actor, undefined, first.run);
    expect(DDBCharacterImporter.runningImport(actor.id)).toBeDefined();

    const notifier = vi.fn();
    const second = vi.fn(async () => true);
    await expect(DDBCharacterImporter.runExclusiveImport(actor, notifier, second)).resolves.toBe(false);
    expect(second).not.toHaveBeenCalled();
    expect((globalThis as any).ui.notifications.warn).toHaveBeenCalledTimes(1);
    expect(notifier).toHaveBeenCalledWith(expect.stringContaining("already being imported"), { isError: true });

    first.finish(true);
    await expect(firstResult).resolves.toBe(true);
    expect(DDBCharacterImporter.runningImport(actor.id)).toBeUndefined();

    const third = vi.fn(async () => true);
    await expect(DDBCharacterImporter.runExclusiveImport(actor, undefined, third)).resolves.toBe(true);
    expect(third).toHaveBeenCalledTimes(1);
  });

  it("lets different actors import at the same time", async () => {
    const first = deferredImport();
    const firstResult = DDBCharacterImporter.runExclusiveImport(makeActor("actorOneIIIIIIII"), undefined, first.run);
    const other = vi.fn(async () => true);
    await expect(DDBCharacterImporter.runExclusiveImport(makeActor("actorTwoIIIIIIII"), undefined, other)).resolves.toBe(true);
    expect(other).toHaveBeenCalledTimes(1);
    first.finish(true);
    await firstResult;
  });

  it("releases the actor when the import throws", async () => {
    const actor = makeActor();
    const first = deferredImport();
    const firstResult = DDBCharacterImporter.runExclusiveImport(actor, undefined, first.run);
    first.fail(new Error("boom"));
    await expect(firstResult).rejects.toThrow("boom");
    expect(DDBCharacterImporter.runningImport(actor.id)).toBeUndefined();
  });

  it("settles the running import before a window waiting on it re-enables Import", async () => {
    const actor = makeActor();
    const first = deferredImport();
    const firstResult = DDBCharacterImporter.runExclusiveImport(actor, undefined, first.run);
    const running = DDBCharacterImporter.runningImport(actor.id)!;
    // what DDBCharacterManager sees when its wait on the running import fires
    const seen = running.then(() => DDBCharacterImporter.runningImport(actor.id));
    first.finish(true);
    await firstResult;
    await expect(seen).resolves.toBeUndefined();
  });
});
