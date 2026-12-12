import DDBEnricherData from "../data/DDBEnricherData";
import { removeItemCasts } from "./_ItemActivities";
import { activityDuration, activityTransform, transformProfile, transformSettings } from "../data/ActivityShapes";

/**
 * Lilypad Tonic (The Crooked Moon Part One): drinking gives the effect of Polymorph without
 * Concentration, turning you into a Frog. DDB's Polymorph cast becomes a transform activity with the
 * Frog as its one form, named by its DDB id so the profile resolver finds it, and Polymorph's
 * settings (your Hit Points kept, Temporary Hit Points equal to the Frog's). Heightened Potency's six
 * doses are a quantity set by hand.
 */
export default class LilypadTonic extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.TRANSFORM,
      name: "Drink",
      activationType: "bonus",
      activationCondition: "No Concentration; you revert when the Frog's Temporary Hit Points are gone, or after 1 hour",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
        transform: activityTransform({ customize: true, mode: "" }),
        settings: transformSettings({
          effects: ["otherOrigin", "origin", "spell"],
          keep: ["hp", "type"],
          merge: [],
          other: [],
          spellLists: [],
          tempFormula: "@source.attributes.hp.max",
          minimumAC: "",
          preset: "",
          transformTokens: true,
        }),
        profiles: [transformProfile({
          cr: "",
          minLevel: null,
          maxLevel: null,
          movement: [],
          name: `Frog#${this.is2014 ? 16866 : 4775816}`,
          sizes: [],
          types: [],
          uuid: "",
        })],
      },
    };
  }

  override async cleanup(): Promise<void> {
    removeItemCasts(this.data, ["Polymorph"]);
  }

}
