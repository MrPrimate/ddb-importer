import DDBEnricherData from "../data/DDBEnricherData";
import { attunementCheck, itemFeature } from "./_ItemActivities";

/**
 * Pnakotic Manuscripts (Cthulhu by Torchlight): attuned by a DC 15 Intelligence (Religion) check.
 * DDB's effect carries the Dexterity save Advantage, +10 speed and +1 AC; this adds the doubled
 * initiative bonus (your Dexterity modifier again) and the once-per-turn teleport back along your
 * move. The accelerated aging is by hand.
 */
export default class PnakoticManuscripts extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Step Back in Time", {
        condition: "Once per turn while moving: teleport back to any spot you occupied during your current move",
      }),
      attunementCheck("int", "rel", "15", "To attune to the manuscripts"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Pnakotic Manuscripts: Between Time's Beats",
        changes: [helper.unsignedAddChange("@abilities.dex.mod", 20, "system.attributes.init.roll.bonus")],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "You double your bonus to initiative: your Dexterity modifier is added a second time (add any other initiative bonuses again by hand).",
        },
      },
    ];
  }

}
