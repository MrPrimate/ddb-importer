import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, activityTransform, transformProfile, transformSettings } from "../data/ActivityShapes";

/**
 * Mosspot (Obojima: Tales from the Tall Grass): you polymorph into a mossling spirit, as the spell,
 * for 1 hour without Concentration. A transform into the book's Mosslings, named by its DDB id so the
 * profile resolver finds it, with dnd5e's Polymorph settings: Temporary Hit Points equal to the
 * form's Hit Points. Reverting at the end of the hour is by hand, as for any dnd5e transform.
 */
export default class Mosspot extends DDBEnricherData {

  static MOSSLINGS = "Mosslings#5322030";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.TRANSFORM,
      name: "Drink",
      activationType: "bonus",
      activationCondition: "No Concentration",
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
          name: Mosspot.MOSSLINGS,
          sizes: [],
          types: [],
          uuid: "",
        })],
      },
    };
  }

}
