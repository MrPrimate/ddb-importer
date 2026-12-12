import DDBEnricherData from "../data/DDBEnricherData";
import { activityTransform, durationPatch, transformProfile, transformSettings } from "../data/ActivityShapes";

/**
 * The Wisdom save applies a marker that ends with the concentration. The duration is
 * 1 hour plus 1 per slot level above 2nd: the marker carries no duration of its own, so dnd5e stamps
 * the scaled activity duration on it when applied. Transform (slot-free, applied after the save
 * fails) turns the beast into DDB's Commoner of the spell's ruleset, linked from the monster
 * compendium (and munched into it if absent) by resolveTransformProfileUuids. It keeps its mental
 * ability scores and biography. Everything else, hit points included, comes from the Commoner, so
 * the beast's own hit points return when it reverts. dnd5e has no setting that keeps alignment, and
 * reverting (at the end of the spell or at 0 hit points, carrying excess damage over) is done from
 * the sheet.
 */
export default class BeastTransmutation extends DDBEnricherData {

  // DDB monster ids, as "Name#ddbId" profile names
  static COMMONER_2014 = "Commoner#16829";

  static COMMONER_2024 = "Commoner#5194951";

  override get activity(): IDDBActivityData {
    return {
      data: {
        duration: durationPatch({ units: "hour", value: "@item.level - 1", concentration: true, override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Transform",
          type: DDBEnricherData.ACTIVITY_TYPES.TRANSFORM,
        },
        build: {
          noSpellslot: true,
          noConcentration: true,
        },
        overrides: {
          noConsumeTargets: true,
          removeSpellSlotConsume: true,
          name: "Transform",
          data: {
            transform: activityTransform({ customize: true, mode: "" }),
            settings: transformSettings({
              effects: ["origin", "otherOrigin", "spell"],
              keep: ["mental", "bio"],
              merge: [],
              other: [],
              spellLists: [],
              tempFormula: "",
              minimumAC: "",
              preset: "",
              transformTokens: true,
            }),
            profiles: [
              transformProfile({
                cr: "",
                minLevel: null,
                maxLevel: null,
                movement: [],
                name: this.is2014 ? BeastTransmutation.COMMONER_2014 : BeastTransmutation.COMMONER_2024,
                sizes: [],
                types: [],
              }),
            ],
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Beast Transmutation: Humanoid Form",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SAVE],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Transformed into a humanoid with a commoner's statistics, keeping your mental ability scores, alignment and personality. You revert when the spell ends or you drop to 0 hit points; excess damage carries over to your normal form.",
        },
      },
    ];
  }

}
