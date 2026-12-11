import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses, rangePatch } from "../../data/ActivityShapes";

/**
 * Durable Summons (Conjuration wizard, level 14). The 2024 feature gives twice the wizard level in
 * Temporary Hit Points and, while they last, Resistance to most damage types; the 2014 feature is a
 * flat 30 Temporary Hit Points and nothing else.
 */
export default class DurableSummons extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Durable Summons",
      targetType: "creature",
      activationType: "special",
      activationCondition: this.is2014
        ? "When a Conjuration spell summons or creates a creature"
        : "When a Conjuration spell cast with a spell slot summons or creates a creature",
      // the feature has no uses of its own
      noConsumeTargets: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: this.is2014 ? "30" : `2 * @classes.${this.classIdentifier("Wizard")}.levels`,
          types: ["temphp"],
        }),
        range: rangePatch({ units: "spec" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "", spent: null }) };
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) return [];
    return [
      {
        name: "Durable Summons: Resistances",
        activityMatch: "Durable Summons",
        changes: DDBEnricherData.allDamageTypes(["force", "necrotic", "psychic", "radiant"])
          .map((type) => DDBEnricherData.ChangeHelper.damageResistanceChange(type)),
        options: {
          description: "Resistance to every damage type except Force, Necrotic, Psychic and Radiant while the temporary hit points from Durable Summons last. Remove this effect when they are gone.",
        },
      },
    ];
  }

}
