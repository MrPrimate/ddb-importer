import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, setItemCastDetails } from "./_ItemActivities";
import { activityRange, instantDuration, reactionActivation, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Shock and Ore (Frontiers of Eberron: Quickstone), a pair of war picks attuned as one: while
 * wielding both they are Light (added to the record) and DDB's +1 and 3 shared charges stand. Shock
 * spends a charge as a Bonus Action on a melee hit for 2d8 Lightning, and the creature can't take
 * Reactions until the start of its next turn. Ore's Earth Tremor, cast on a melee hit with a charge,
 * is a Reaction centred on the target, so its range and 10-foot radius are moved off the caster.
 */
export default class ShockAndOre extends DDBEnricherData {

  static SHOCK = "Shock";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(ShockAndOre.SHOCK, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["lightning"] })],
        activationType: "bonus",
        condition: "You hit a target with a melee attack using Shock",
        range: specialRange("The creature hit"),
        charges: "1",
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    const properties = Array.from((this.data.system as { properties?: Iterable<string> } | undefined)?.properties ?? []);
    return { data: { system: { properties: [...new Set([...properties, "lgt"])] } } };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Shocked",
      activityMatch: ShockAndOre.SHOCK,
      options: { transfer: false, durationSeconds: null, expiry: "targetStart", description: "Can't take Reactions until the start of its next turn." },
      midiChanges: [DDBEnricherData.ChangeHelper.midiNoReactionsChange()],
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Earth Tremor": {
        activation: reactionActivation("You hit a target with a melee attack using Ore: the tremor is centred on the target"),
        range: activityRange({ units: "spec", value: "", special: "Centred on the creature hit" }),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature other than you within 10 feet of the creature hit",
          template: templatePatch({ count: "1", contiguous: false, stationary: false, type: "radius", size: "10", width: "", height: "", units: "ft" }),
        }),
      },
    });
  }

}
