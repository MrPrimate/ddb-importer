import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * Accursed Death: the first failed save only poisons. The 3d6 necrotic the parser put on the save
 * (twice) belongs to the curse after two failed saves and its daily repeat, so it is a separate
 * Curse Damage roll on one cursed creature, followed by the Hit Point Maximum Reduction by the
 * necrotic rolled. The parser leaves the reduction to an enricher that adds its own damage roll.
 * The Curse Damage roll applies the curse: no regaining hit points (healing immunity).
 */
export default class AccursedDeath extends _MonsterFeatureSupport {

  static CURSE = "A creature cursed by failing two of the saves, and again every 24 hours.";

  // the parser's Poisoned would also link to the Curse Damage roll, which carries an effect
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Status: Poisoned",
        statuses: ["Poisoned"],
        activityTypesMatch: ["save"],
        options: { durationSeconds: 60 },
      },
      {
        name: "Accursed Death: Cursed",
        activityMatch: "Curse Damage",
        options: {
          description: "Cursed: can't regain hit points, and takes 3d6 necrotic damage every 24 hours with the same hit point maximum reduction; a maximum reduced to 0 kills it.",
        },
        changes: [_MonsterFeatureSupport.ChangeHelper.damageImmunityChange("healing", 30)],
      },
    ];
  }

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: {
        damage: damagePatch({ parts: [] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const curse = this.extra("Curse Damage", "ddbCurseDamage01", "damage", {
      generateDamage: true,
      damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "necrotic" })],
      activationOverride: specialActivation(AccursedDeath.CURSE),
    });
    // extra() keeps secondary rolls effect-free; this one carries the curse
    curse.overrides = { ...curse.overrides, noeffect: false };
    return [
      curse,
      this.extra("Hit Point Maximum Reduction", "ddbCurseMaxHp001", "damage", {
        generateDamage: true,
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "0", type: "maximum" })],
        activationOverride: specialActivation(`${AccursedDeath.CURSE} The hit point maximum is reduced by the necrotic damage taken (enter the reduction as the situational bonus).`),
      }),
    ];
  }

}
