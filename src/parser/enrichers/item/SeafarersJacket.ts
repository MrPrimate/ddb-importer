import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";

/**
 * Seafarer's Jacket (The Griffon's Saddlebag: Book One): DDB's effect gives a Swim Speed equal to your
 * Speed and Navigator's Tools proficiency; Expertise if already proficient is DDB's restriction, so a
 * disabled toggle carries it. Fog cloud once per dawn (DDB's), cast at level 2.
 */
export default class SeafarersJacket extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Seafarer's Jacket: Navigator's Expertise",
      changes: [DDBEnricherData.ChangeHelper.upgradeChange("2", 30, "system.tools.navg.value")],
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: "Expertise with Navigator's Tools if you were already proficient with them. Enable this effect if so.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { "Fog Cloud": { level: 2 } });
  }
}
