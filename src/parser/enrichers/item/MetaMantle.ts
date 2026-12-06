import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Meta Mantle (The Griffon's Saddlebag: Book Two, attunement by a sorcerer): you can change your
 * known Metamagic options when you finish a long rest, and three more options become available, each
 * spending the wearer's Sorcery Points (linked on a character import, as the Bloodwell Vial's):
 * Delayed Spell (3), Emergency Spell (6, a reaction) and Expanded Spell (2).
 */
export default class MetaMantle extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  static option(name: string, points: number, activationType: TActivationCost, condition: string): IDDBAdditionalActivity {
    const activity = itemFeature(name, { activationType, condition });
    foundry.utils.mergeObject(activity.overrides as object, {
      noConsumeTargets: false,
      additionalConsumptionTargets: [{ type: "itemUses", target: "feat:sorcery-points", value: `${points}`, scaling: { mode: "", formula: "" } }],
    });
    return activity;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      MetaMantle.option("Delayed Spell", 3, "special", "Metamagic, if you know it: when you Ready a spell that targets a point within its range, choose a point you can see within range. Readying it doesn't need concentration, you can release it as a reaction within 1 minute, and it targets that point as if cast from where you took the Ready action. One spell readied this way at a time; it fades unreleased after 1 minute"),
      MetaMantle.option("Emergency Spell", 6, "reaction", "Metamagic, if you know it: a creature hits you with an attack or you take damage. Cast a spell with a casting time of 1 action or 1 bonus action"),
      MetaMantle.option("Expanded Spell", 2, "special", "Metamagic, if you know it: when you cast a spell with an area, increase it: a line's length by 15 feet, a cone's or cube's size by 5 feet, a sphere's radius by 5 feet, or a cylinder's diameter by 5 feet or height by 10 feet"),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      replaceActivityUses: true,
      descriptionSuffix:
        "<p>The Metamagic options spend a Sorcery Points feature on your sheet. A character import links it; otherwise "
        + "select that feature in each option's Item Uses consumption target.</p>",
    };
  }

}
