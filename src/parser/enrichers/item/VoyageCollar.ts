import DDBEnricherData from "../data/DDBEnricherData";
import EffectGenerator from "../effects/EffectGenerator";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, activityRange, feetRange } from "../data/ActivityShapes";

/**
 * Voyage Collar (The Griffon's Saddlebag: Book Two): an action puts it on a willing Medium or smaller
 * creature, bonding a friendly beast companion or familiar to you. Once per dawn (DDB's use) a bonus
 * action enlarges the bonded creature within 30 feet for up to 8 hours: it becomes Large, gains +2
 * AC while it wears no armor and 10 feet of speed, and is equipped with a bridle, reins and saddle.
 *
 * Not automated: the riding horse's carrying capacity, and the bond failing on a transformed creature.
 */
export default class VoyageCollar extends DDBEnricherData {

  static ENLARGE = "Enlarge Companion";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Place the Collar", {
        activationType: "action",
        condition: "On a willing Medium or smaller creature. On a friendly beast companion or familiar, speak the command word as part of the action to bond it to you until the collar is removed",
        range: activityRange({ units: "touch", value: "" }),
        targetCreature: true,
      }),
      itemFeature(VoyageCollar.ENLARGE, {
        activationType: "bonus",
        condition: "Speak the command word while you can see the bonded creature: it grows to Large if there is space. Ends early if it drops to 0 hit points or you end it as a bonus action",
        charges: "1",
        range: feetRange("30"),
        targetCreature: true,
        duration: activityDuration({ units: "hour", value: "8" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const unarmored = EffectGenerator.UNARMORED_AC_CONDITION;
    const ac = helper.unsignedAddChange("2", 18, "system.attributes.ac.bonus");
    if (unarmored) ac.conditions = helper.conditions([unarmored]);
    const enlarged: IDDBEffectHint = {
      name: "Voyage Collar: Enlarged",
      activityMatch: VoyageCollar.ENLARGE,
      options: {
        transfer: false,
        durationSeconds: 28800,
        description: "The creature is Large, gains a +2 bonus to AC while it isn't wearing armor, and its speed increases by 10 feet. It is equipped with a bridle, reins and saddle, understands the directions of a friendly rider, and can carry as much as a riding horse.",
      },
      changes: [
        helper.overrideChange("lg", 30, "system.traits.size"),
        ...(unarmored ? [ac] : []),
        helper.addChange("10", 20, "system.attributes.movement.speeds.walk"),
      ],
    };
    if (unarmored) return [enlarged];
    return [
      enlarged,
      {
        // dnd5e before 6.1 can't gate a change on worn armor: the bonus is a separate effect, applied
        // only to an unarmored creature, as Ao Hai's Fang's scales
        name: "Voyage Collar: Enlarged (Unarmored)",
        activityMatch: VoyageCollar.ENLARGE,
        changes: [ac],
        options: {
          transfer: false,
          durationSeconds: 28800,
          description: "The enlarged creature gains a +2 bonus to AC. Apply this only if it isn't wearing armor.",
        },
      },
    ];
  }

}
