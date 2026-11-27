import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The cube grows by 5 feet per slot level above 1st, read from the slot at use. A failed save
 * Blinds the creature until it leaves the Darkness, which lasts until the end of the caster's next
 * turn, so the Blinded effect ends then at the latest; leaving the area earlier is by hand.
 */
export default class TideOfDarkness extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "cube", size: "10 + 5 * @scaling.increase", width: "", height: "", units: "ft" },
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
        name: "Tide of Darkness: Blinded",
        activityMatch: "Cast",
        statuses: ["Blinded"],
        options: {
          expiry: "sourceEnd",
          description: "You are Blinded until you are no longer in the area of Darkness, which lasts until the end of the caster's next turn.",
        },
      },
    ];
  }

}
