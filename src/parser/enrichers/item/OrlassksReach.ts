import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { durationPatch, instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Orlassk's Reach: dominate monster on an Aberration once per dawn (the item's use), and a touch
 * that petrifies as flesh to stone (DC 18) whenever you touch a creature, unwilled. The petrifying
 * touch is the flesh to stone cast, free, at touch range, with no concentration and no way to end
 * it early. Stone Speaking is an at-will Magic action over an immobile 30-foot emanation. The
 * parser's bare utility would spend the dawn use beside the dominate monster cast, so it is dropped.
 */
export default class OrlassksReach extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Stone Speaking", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noTemplate: false,
        data: {
          duration: instantDuration(),
          target: targetPatch({
            type: "",
            count: "",
            choice: false,
            special: "",
            template: { count: "1", contiguous: false, stationary: true, type: "radius", size: "30", units: "ft" },
            override: true,
          }),
        },
      }, {
        activationOverride: {
          type: "action",
          value: 1,
          condition: "Question the stones in the area about the past day; talk with an earth elemental or Petrified creature there",
        },
        generateTarget: false,
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: ["Flesh to Stone"] });
    setItemCastDetails(this.data, {
      "Flesh to Stone": {
        activation: { type: "special", value: null, condition: "Any creature you touch with the stone fingertips, whether you will it or not" },
        range: { value: "", units: "touch" },
        duration: durationPatch({ units: "minute", value: "1", special: "You can't end it early", concentration: false }),
        // dnd5e 6.0 keeps a cast spell's concentration under a duration override
        ignoreProperties: ["concentration"],
        dc: 18,
      },
      "Dominate Monster": {
        activation: { type: "action", value: 1, condition: "An Aberration only" },
        dc: 18,
      },
    });
  }

}
