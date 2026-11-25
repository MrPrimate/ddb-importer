import DDBEnricherData from "../data/DDBEnricherData";

/**
 * DDB splits the trance into separate Charmed and Incapacitated effects; a failed save gives one
 * effect with both and a speed of 0, which ends when the creature takes damage or is shaken out of
 * it. Creatures that can't be charmed succeed automatically, and those fighting the caster's side
 * have Advantage, both resolved by hand.
 */
export default class FireDance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: true, special: "Creatures of your choice that see the dance" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fire Dance",
        activityMatch: "Cast",
        statuses: ["Charmed", "Incapacitated"],
        options: {
          description: "Charmed and Incapacitated, with a speed of 0. The spell ends for you if you take any damage or someone uses an action to shake you out of your stupor.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 20),
        ],
        daeSpecialDurations: ["isDamaged"],
      },
    ];
  }

}
