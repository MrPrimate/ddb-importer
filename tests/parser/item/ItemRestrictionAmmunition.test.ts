// @vitest-environment jsdom
/**
 * A "Restriction:" attack on an ammunition weapon that rolls only the extra damage adds to the shot the
 * weapon's own attack fired, so it is flagged to spend no ammunition (hooks/init/attackAmmunition); one
 * that includes the weapon's damage is the shot itself and spends it. Built on real DDB payloads from
 * the private audit fixture submodule (tests/audit/fixtures/items). Skips when the submodule is not
 * populated.
 */
import { findItemDefinitions, importFixtureItems, itemFixturesPresent, setupItemFixtureEnvironment } from "./_itemFixtures";

const OATHBOW = "112130694:4686";
const GIANT_SLAYER_LONGBOW = "112130694:9228673";
const DRAGON_SLAYER_LONGBOW = "112130694:9228500";
const HOLY_AVENGER_LONGBOW = "112130694:9228751";
// an extra 1d6 of a chosen type on every hit, rolled alone
const GHAAL_SHAARAT_LONGBOW = "112130694:11122572";
const WANTED = [OATHBOW, GIANT_SLAYER_LONGBOW, DRAGON_SLAYER_LONGBOW, HOLY_AVENGER_LONGBOW, GHAAL_SHAARAT_LONGBOW];

describe.skipIf(!itemFixturesPresent())("restriction attacks on ammunition weapons", () => {
  let built = new Map<string, any>();

  beforeAll(async () => {
    await setupItemFixtureEnvironment();
    built = await importFixtureItems([...findItemDefinitions(WANTED).values()], true);
  }, 120_000);

  const attacks = (key: string) => {
    const doc = built.get(key);
    expect(doc, key).toBeDefined();
    return Object.values(doc.system.activities as Record<string, any>).filter((activity) => activity.type === "attack");
  };

  it.each(WANTED)("%s flags only an attack rolling the extra damage alone", (key) => {
    const all = attacks(key);
    const restricted = all.filter((activity) => (activity.name ?? "").startsWith("Restriction:"));
    expect(restricted.length).toBeGreaterThan(0);
    for (const activity of all) {
      const flagged = activity.flags?.ddbimporter?.noAmmunition ?? false;
      expect(flagged, activity.name).toBe(restricted.includes(activity) && !activity.damage.includeBase);
    }
  });

  it("covers both shapes", () => {
    const restricted = (key: string) => attacks(key).filter((activity) => (activity.name ?? "").startsWith("Restriction:"));
    expect(restricted(GIANT_SLAYER_LONGBOW).map((activity) => activity.damage.includeBase)).toEqual([true]);
    expect(restricted(GHAAL_SHAARAT_LONGBOW).map((activity) => [activity.damage.includeBase, activity.flags?.ddbimporter?.noAmmunition]))
      .toEqual([[false, true]]);
  });
});
