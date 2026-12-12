import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, instantDuration, specialRange, targetPatch } from "../data/ActivityShapes";

/**
 * Ammunition of Slaying, every ammunition record: a creature of the ammunition's type that takes
 * damage from it makes a DC 17 Constitution save, taking an extra 6d10 damage on a failure or half on
 * a success; the ammunition then becomes nonmagical (by hand). DDB's parsed save carries no damage.
 * The type is DDB's damage modifier's: force on the 2024 records, piercing on the 2014 Arrow of
 * Slaying. The official item's shape: one Slaying Save. A record that is not DDB's slaying
 * ammunition (a character's item renamed "... of Slaying") is left as parsed.
 */
export default class AmmunitionOfSlaying extends DDBEnricherData {

  get #definition(): { type?: string; grantedModifiers?: { type?: string; subType?: string }[] } {
    return (foundry.utils.getProperty(this.ddbParser, "ddbDefinition") ?? {}) as
      { type?: string; grantedModifiers?: { type?: string; subType?: string }[] };
  }

  get #damageType(): string {
    const modifier = (this.#definition.grantedModifiers ?? []).find((mod) => mod.type === "damage");
    return modifier?.subType && DDBEnricherData.allDamageTypes().includes(modifier.subType) ? modifier.subType : "force";
  }

  override get activity(): IDDBActivityData | null {
    const ddbName = String(foundry.utils.getProperty(this.ddbParser, "ddbName") ?? "");
    if (this.#definition.type !== "Ammunition" || !ddbName.includes("of Slaying")) return null;
    return {
      name: "Slaying Save",
      activationType: "special",
      activationCondition: "A creature of the ammunition's type takes damage from it",
      noConsumeTargets: true,
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 6, denomination: 10, type: this.#damageType, scalingMode: "none", scalingNumber: null }),
      ],
      noTemplate: true,
      data: {
        damage: damagePatch({ onSave: "half" }),
        duration: instantDuration(),
        range: specialRange("The creature the ammunition hit"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "Of the ammunition's creature type",
          override: true,
        }),
      },
    };
  }

}
