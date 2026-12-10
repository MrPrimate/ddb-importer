import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Dragon Frog Transmutation (Obojima: Tales from the Tall Grass): drinking turns you into an Elder
 * Dragon Frog, as if by True Polymorph, for 1 minute (10 minutes if a Dragon Fang of Yutro was used
 * in the brewing, by hand). A transform with the book's Elder Dragon Frog as its one form, named by
 * its DDB id so the profile resolver finds it, and dnd5e's True Polymorph settings: your Hit Points
 * kept, but not your creature type, and Temporary Hit Points equal to the form's. Reverting at the
 * end of the duration is by hand, as for any dnd5e transform.
 */
export default class DragonFrogTransmutation extends DDBEnricherData {

  static ELDER_DRAGON_FROG = "Elder Dragon Frog#5321998";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.TRANSFORM,
      name: "Drink",
      activationType: "bonus",
      activationCondition: "No Concentration; 10 minutes if a Dragon Fang of Yutro was used in the brewing",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
        transform: { customize: true, mode: "", preset: "" },
        settings: {
          preset: "",
          effects: ["otherOrigin", "origin", "spell"],
          keep: ["hp"],
          merge: [],
          other: [],
          spellLists: [],
          transformTokens: true,
          minimumAC: "",
          tempFormula: "@source.attributes.hp.max",
        },
        profiles: [{
          _id: foundry.utils.randomID(),
          name: DragonFrogTransmutation.ELDER_DRAGON_FROG,
          uuid: "",
          cr: "",
          level: { min: null, max: null },
          sizes: [],
          types: [],
          movement: [],
        }],
      },
    };
  }

}
