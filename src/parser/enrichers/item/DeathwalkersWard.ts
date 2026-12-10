import { utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, fillUnstagedMagicalBonus, itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Deathwalker's Ward, a Vestige of Divergence (Tal'Dorei Campaign Setting Reborn; Dormant, Awakened,
 * Exalted, the unsuffixed record carrying the exalted text): studded leather with a +1, +2 or +3 AC
 * bonus (DDB's) and Advantage on death saving throws. Awakened: resistance to one of acid, cold,
 * fire, lightning, necrotic or poison, chosen again when you finish a short rest (Choose
 * Resistance, a disabled effect per type on the armor to enable). Exalted: raven wings as a bonus action, a flying speed of 60 feet
 * for 1 hour, once per long rest (the item's use, kept spent across a re-import; DDB's recovered on a
 * short rest). The unsuffixed record's effect gave every resistance and the flight at once, and it
 * gets the exalted +3 DDB left off.
 */
export default class DeathwalkersWard extends DDBEnricherData {

  static TYPES = ["acid", "cold", "fire", "lightning", "necrotic", "poison"];

  static CHOOSE = "Choose Resistance";

  static WINGS = "Raven Wings";

  get stage(): number {
    return artifactStage(this.ddbName);
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.stage >= 2 ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData {
    if (this.stage < 2) return {};
    return {
      name: DeathwalkersWard.WINGS,
      activationType: "bonus",
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stage < 1) return [];
    return [
      itemFeature(DeathwalkersWard.CHOOSE, {
        activationType: "shortRest",
        condition: "When you attune, and again when you finish a short rest: enable one resistance effect on the armor and disable the others",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Deathwalker's Ward",
        changes: [helper.advantageDeathSaveChange()],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Advantage on death saving throws while wearing the armor." },
      },
      ...(this.stage >= 1
        // on the armor, so dnd5e suppresses the chosen one while the armor is off or unattuned
        ? DeathwalkersWard.TYPES.map((type) => ({
          name: `Deathwalker's Ward: ${utils.capitalize(type)} Resistance`,
          changes: [helper.damageResistanceChange(type)],
          options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `Resistance to ${type} damage while wearing the armor, until you choose again.` },
        }))
        : []),
      ...(this.stage >= 2
        ? [{
          name: "Deathwalker's Ward: Raven Wings",
          activityMatch: DeathwalkersWard.WINGS,
          changes: [helper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly")],
          options: { transfer: false, durationSeconds: 3600, description: "Large black raven wings give you a flying speed of 60 feet." },
        }]
        : []),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...(this.stage >= 2 ? itemUses(this, "1", [{ period: "lr", type: "recoverAll", formula: "" }]) : {}),
      func: ({ enricher }) => fillUnstagedMagicalBonus(enricher, 3),
    };
  }

}
