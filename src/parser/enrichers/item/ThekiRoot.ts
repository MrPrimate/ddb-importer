import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Theki Root (Explorer's Guide to Wildemount): an action to eat a dose gives Advantage on saving
 * throws against poisonous or toxic substances for 8 hours. AC5e grants it on saves against the
 * poisoned condition; otherwise the effect describes it.
 */
export default class ThekiRoot extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      targetSelf: true,
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Theki Root",
        options: {
          transfer: false,
          durationSeconds: 28800,
          description: "You have Advantage on saving throws against the effects of poisonous or toxic substances.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("riderStatuses.poisoned", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
      },
    ];
  }

}
