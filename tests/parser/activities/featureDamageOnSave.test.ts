// CharacterFeatureFactory must load first, it initialises the feature class chain
import "../../../src/parser/features/CharacterFeatureFactory";
import DDBFeatureActivity from "../../../src/parser/activities/DDBFeatureActivity";
import DDBBasicActivity from "../../../src/parser/activities/DDBBasicActivity";

const part = { number: 1, denomination: 8, bonus: "", types: ["necrotic"] } as any;

/** A feature save activity's damage built from an enricher's damageParts, as Infectious Bites is. */
function damageFrom(options: Record<string, any>): any {
  const activity: any = Object.assign(Object.create(DDBFeatureActivity.prototype), {
    type: "save",
    ddbParent: {},
    foundryFeature: { type: "feat" },
    data: {},
  });
  activity._generateDamage({ parts: [part], ...options });
  return activity.data.damage;
}

describe("DDBFeatureActivity._generateDamage onSave", () => {
  it.each(["none", "full", "half"])("keeps an enricher's onSave %s", (onSave) => {
    expect(damageFrom({ onSave }).onSave).toBe(onSave);
  });

  it("leaves onSave to dnd5e's half default when the enricher does not set it", () => {
    expect(damageFrom({}).onSave).toBeUndefined();
  });
});

describe("DDBFeatureActivity.build", () => {
  it("forwards an enricher's onSave to the damage it generates", () => {
    // the base build would generate the rest of the activity; only the damage hand-off matters here
    const originalBuild = DDBBasicActivity.prototype.build;
    DDBBasicActivity.prototype.build = function () {
      // stubbed
    };
    try {
      const activity: any = Object.assign(Object.create(DDBFeatureActivity.prototype), {
        type: "save",
        ddbParent: {},
        foundryFeature: { type: "feat" },
        data: {},
      });
      activity.build({
        generateActivation: false,
        generateConsumption: false,
        generateDuration: false,
        generateRange: false,
        generateTarget: false,
        generateDamage: true,
        damageParts: [part],
        onSave: "none",
      });
      expect(activity.data.damage.onSave).toBe("none");
    } finally {
      DDBBasicActivity.prototype.build = originalBuild;
    }
  });
});
