import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * A Grim Hollow weapon whose trigger forces a DC 15 Constitution save or the Stunned condition
 * until the end of the target's next turn (Coldrazor, Corrupted Tusk-Dagger): the parsed save is
 * rebuilt as a special-trigger save on the creature hit.
 *
 * abstract keeps the barrel builder from exporting it as an enricher.
 */
export default abstract class GrimHollowStunningWeapon extends DDBEnricherData {

  abstract get stunName(): string;

  abstract get stunCondition(): string;

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.data.type !== "weapon") return [];
    return [
      itemProperty(this.stunName, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "15" },
        condition: this.stunCondition,
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: specialDuration("Until the end of the target's next turn") },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: `${this.stunName}: Stunned`,
      activityMatch: this.stunName,
      statuses: ["Stunned"],
      options: { transfer: false, durationSeconds: 12, expiry: "targetEnd" },
    }];
  }

}
