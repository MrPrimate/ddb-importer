import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import GrimHollowWeaponProperties from "./_GrimHollowWeaponProperties";
import { itemFeature, itemProperty, itemUses } from "./_ItemActivities";
import { activityRoll, specialRange } from "../data/ActivityShapes";

/**
 * Tormach's Blessed weapons (Grim Hollow Campaign Guide), every "Tormach's Blessed <weapon>" record:
 * when you hit, the target makes a DC 15 Strength save or falls Prone (Tormach's Blessing, after
 * the hit, spending the weapon's one use). Only a failed save spends the blessing until the next
 * dawn, so the condition says to refund the use from the chat card when the target succeeds. Each
 * dawn a d20 is rolled (Dawn Blessing Roll), ending the blessing on a 1 or 2. A Grim Hollow weapon
 * keeps its Entangling or Cumbersome property, as LycanWeapon does. DDB types the family root as
 * ammunition: it gets no activity or use.
 */
export default class TormachsBlessedWeapon extends WeaponProperties {

  static BLESSING = "Tormach's Blessing";

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  get entangling(): boolean {
    return this.isWeapon && GrimHollowWeaponProperties.hasProperty(this, "Entangling");
  }

  get cumbersome(): boolean {
    return this.isWeapon && GrimHollowWeaponProperties.hasProperty(this, "Cumbersome");
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    return [
      itemProperty(TormachsBlessedWeapon.BLESSING, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], dc: "15" },
        condition: "You hit with the weapon: the target falls Prone on a failed save. Only a failure spends the blessing until the next dawn; if the target succeeds, refund the use from the chat card",
        range: specialRange("The creature hit"),
        charges: "1",
      }),
      itemFeature("Dawn Blessing Roll", {
        condition: "At each dawn: on a 1 or 2 the blessing ends and the weapon loses this property",
        roll: activityRoll({ formula: "1d20", name: "Dawn Blessing Roll" }),
      }),
      ...(this.entangling ? GrimHollowWeaponProperties.entangleActivities() : []),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isWeapon) return [];
    return [
      {
        name: "Tormach's Blessing: Prone",
        activityMatch: TormachsBlessedWeapon.BLESSING,
        statuses: ["Prone"],
        options: { transfer: false, durationSeconds: null },
      },
      ...(this.entangling ? [GrimHollowWeaponProperties.entangledEffect()] : []),
    ];
  }

  override get override(): IDDBOverrideData {
    return this.isWeapon
      ? itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }])
      : this.noItemUses;
  }

  override async cleanup(): Promise<void> {
    const activities = Object.values(this.data.system.activities ?? {}) as I5eActivity[];
    if (this.cumbersome) GrimHollowWeaponProperties.applyCumbersome(activities);
    if (this.entangling) GrimHollowWeaponProperties.fixEscape(activities);
  }

}
