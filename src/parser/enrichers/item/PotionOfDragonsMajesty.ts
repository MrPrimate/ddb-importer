import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, activityTransform, transformProfile, transformSettings } from "../data/ActivityShapes";

/**
 * Potion of Dragon's Majesty (Fizban's Treasury of Dragons): drinking it transforms you for 1 hour
 * into an adult dragon of the scale's kind (chromatic, gem or metallic), keeping your languages,
 * personality and memories, without Change Shape, legendary or lair actions. A transform whose one
 * profile picks any Huge dragon up to CR 17 (an adult), as the scale's dragon is not named on the
 * record (as Wild Shape's picker). Languages and biography are kept.
 */
export default class PotionOfDragonsMajesty extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.TRANSFORM,
      name: "Drink",
      activationType: "action",
      activationCondition: "Pick the adult dragon of the scale's kind (dnd5e's transform permission, or the GM); no Change Shape, legendary or lair actions; revert by hand after 1 hour",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
        // a CR-filtered profile with no form, so the Transform button opens dnd5e's picker on dragons
        transform: activityTransform({ customize: true }),
        settings: transformSettings({
          preset: "",
          // the dragon's statistics replace yours: only the effects polymorph keeps
          effects: ["origin", "otherOrigin", "spell"],
          keep: ["languages", "bio"],
          merge: [],
          other: [],
          spellLists: [],
          transformTokens: true,
          minimumAC: "",
          tempFormula: "",
        }),
        profiles: [transformProfile({
          cr: "17",
          minLevel: null,
          maxLevel: null,
          movement: [],
          name: "Adult Dragon",
          sizes: ["huge"],
          types: ["dragon"],
        })],
      },
    };
  }

}
