import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { activityTemplate, instantDuration, selfRange, specialRange } from "../data/ActivityShapes";

/**
 * Icebreaker Axe (Northlands Worldbook), each "Icebreaker <axe>" record and the "Icebreaker Axe" root
 * (typed as ammunition, so it gets nothing). The extra 3d8 Thunder against an object made of ice is
 * its own damage activity (Ice Breaker) in place of DDB's "Restriction:" attack. As a Magic action
 * you strike an icy surface and spend a charge (DDB's 3, 1d3 at dawn) for a 60-foot Line: each
 * creature makes a DC 15 Strength save or falls Prone (Thunder Line); ice objects in the Line take
 * the 3d8 Thunder from Ice Breaker.
 */
export default class IcebreakerAxe extends WeaponProperties {

  static ICE = "Ice Breaker";

  static LINE = "Thunder Line";

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    const ice = itemProperty(IcebreakerAxe.ICE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      condition: "The axe hits an object made of ice, or an ice object is in your Thunder Line",
      range: specialRange("The ice object"),
      damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, type: "thunder" })],
      data: instant,
    });
    // an object made of ice, never a creature
    if (ice.build) ice.build.targetOverride = { override: true, affects: { count: "1", type: "object", choice: false, special: "An object made of ice" }, template: {} } as IDDBActivityBuild["targetOverride"];
    return [
      ice,
      itemProperty(IcebreakerAxe.LINE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "Strike the axe against an icy surface. Objects made of ice in the Line take 3d8 Thunder damage (Ice Breaker)",
        save: { ability: ["str"], dc: "15" },
        template: activityTemplate({ type: "line", size: "60", width: "5" }),
        range: selfRange(),
        charges: "1",
        data: instant,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isWeapon) return [];
    return [{
      name: "Thunder Line: Prone",
      activityMatch: IcebreakerAxe.LINE,
      statuses: ["Prone"],
      options: { transfer: false, durationSeconds: null },
    }];
  }

  override get override(): IDDBOverrideData {
    return this.isWeapon ? {} : this.noItemUses;
  }

}
