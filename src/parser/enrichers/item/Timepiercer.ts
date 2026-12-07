import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, offMidiHitPath, setItemCastDetails } from "./_ItemActivities";

/**
 * Timepiercer (The Griffon's Saddlebag: Book One): a sword hilt whose sand forms a +2 Rapier as a Bonus
 * Action (Form the Blade). While holding it you can cast haste or slow at save DC 16, each once per dawn
 * (DDB's casts). Constitution saves to maintain Concentration on a spell cast this way have Advantage: a
 * disabled toggle to enable while concentrating on one.
 */
export default class Timepiercer extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemFeature("Form the Blade", {
        activationType: "bonus",
        condition: "Speak the command word to form the Rapier's blade of sand, or repeat it to return the sand to the hourglass",
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Timepiercer: Flowing Sands",
      changes: [DDBEnricherData.ChangeHelper.concentrationRollModeChange(DDBEnricherData.ChangeHelper.ADVANTAGE)],
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: "Enable while concentrating on haste or slow cast from the hilt: Advantage on Constitution saving throws to maintain Concentration on it.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { Haste: { dc: 16 }, Slow: { dc: 16 } });
  }

}
