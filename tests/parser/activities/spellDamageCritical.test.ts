// The feature factory initializes the real activity/enricher dependency chain first.
import "../../../src/parser/features/CharacterFeatureFactory";
import DDBSpellActivity from "../../../src/parser/activities/DDBSpellActivity";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

beforeAll(() => {
  installActivityConfigStubs();
});

const part = { number: 2, denomination: 6, bonus: "", types: ["necrotic"] } as any;

/** A spell damage activity built from an enricher's damageParts, as Hex's rider is. */
function damageFrom(options: Record<string, any>): any {
  const activity: any = Object.assign(Object.create(DDBSpellActivity.prototype), {
    data: { damage: {} },
    spellData: { system: { level: 1 } },
  });
  activity._generateDamage({ damageParts: [part], ...options });
  return activity.data.damage;
}

describe("DDBSpellActivity._generateDamage with enricher damage parts", () => {
  it("keeps an enricher's allowCritical, so an on-hit rider's dice double on a critical hit", () => {
    expect(damageFrom({ allowCritical: true }).critical).toEqual({ allow: true });
  });

  it("leaves critical to dnd5e when the enricher does not set it", () => {
    expect(damageFrom({}).critical).toBeUndefined();
  });

  it("keeps the onSave it is given", () => {
    expect(damageFrom({ onSave: "none" }).onSave).toBe("none");
  });
});
