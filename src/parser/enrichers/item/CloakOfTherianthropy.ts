import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, activityTransform, transformSettings } from "../data/ActivityShapes";

/**
 * Cloak of Therianthropy (Grim Hollow Campaign Guide): Advantage on Strength (Athletics) checks
 * (DDB's), and once per dawn a Magic action transforms you into a wolf, eagle or seal for up to 1
 * hour, otherwise as Polymorph (no concentration is stated), reverting early as a Bonus Action. The
 * Wolf and Eagle are the 2024 ones by DDB id; the only seal DDB publishes is a 2014 one outside the
 * SRD, pinned by its id so a name lookup against the 2024 rules does not miss it. dnd5e's transform
 * button changes the selected tokens and sets no timer, so the condition says to select your own
 * token and revert by hand.
 */
export default class CloakOfTherianthropy extends DDBEnricherData {

  static FORMS = ["Wolf#4775850", "Eagle#5194979", "Seal#1123121"];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Therianthropy",
      activationType: "action",
      activationCondition: "Transform into a wolf, eagle, or seal, otherwise as the Polymorph spell (select only your own token before transforming); you can take a Bonus Action to revert to your normal form, and you revert after 1 hour (both by hand)",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1", concentration: false }),
        transform: activityTransform({ customize: true, mode: "", preset: "polymorph" }),
        settings: transformSettings({
          effects: ["origin", "otherOrigin", "spell"],
          keep: ["bio", "type", "hp"],
          tempFormula: "@source.attributes.hp.max",
          preset: "polymorph",
          transformTokens: true,
        }),
        profiles: CloakOfTherianthropy.FORMS.map((name) => ({
          _id: foundry.utils.randomID(),
          name,
          uuid: "",
          cr: "",
          level: { min: null, max: null },
          sizes: [],
          types: [],
          movement: [],
        })),
      } as Partial<I5eActivity>,
    };
  }

}
