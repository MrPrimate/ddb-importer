import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Trident of Henchantment (One-Shot Wonders: Holiday Adventure Pack): 4 charges, 1d4 at dawn (DDB's).
 * When you take the Attack action with it, you can expend a charge to cast Polymorph (DC 15) on the
 * target, turning it into a hen (AC 10, HP 1, Speed 30 ft) for 1 hour: DDB's cast, tied to the attack.
 * The hen form is chosen by hand (no SRD stat block), as is the d4 roll on the last charge.
 */
export default class TridentOfHenchantment extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      Polymorph: {
        activation: {
          type: "special",
          value: null,
          condition: "When you take the Attack action with the trident: the target becomes a hen (AC 10, HP 1, Speed 30 ft). On the last charge, roll 1d4: on a 1 the trident loses its enchantment",
        },
        duration: durationPatch({ units: "hour", value: "1", special: "", concentration: true }),
      },
    });
  }

}
