// @vitest-environment jsdom
/**
 * A character's inventory row keeps DDB's own count, including the 0 DDB leaves on a stack that has
 * been used up, so a full update does not write a piece back to DDB. Built on real DDB payloads from
 * the private audit fixture submodule (tests/audit/fixtures/items). Skips when the submodule is not
 * populated.
 */
import { findItemDefinitions, importFixtureItems, itemFixturesPresent, setupItemFixtureEnvironment } from "./_itemFixtures";

const DART = "1782728300:16";

describe.skipIf(!itemFixturesPresent())("an inventory row's quantity", () => {
  beforeAll(async () => {
    await setupItemFixtureEnvironment();
  }, 120_000);

  it.each([[0], [1], [12]])("imports a character's %i darts as that many", async (count) => {
    const definitions = [...findItemDefinitions([DART]).values()];
    const built = await importFixtureItems(definitions, false, () => count);
    expect(built.get(DART)?.system.quantity).toBe(count);
  }, 120_000);
});
