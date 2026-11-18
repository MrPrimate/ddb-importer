import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Nakudama's Toxin Bloodline. Poison resistance comes from DDB's modifiers; DDB's
 * advantage on saves against being poisoned is restricted and emits nothing, so with AC5e it is
 * applied when the save would apply the Poisoned condition. The Glob of Poison action has its own
 * enricher.
 */
export default class NakudamasToxinBloodline extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Toxin Bloodline: Poison Saves",
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "Advantage on saving throws against being Poisoned. Automated for the initial save only.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("riderStatuses.poisoned", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
      },
    ];
  }

}
