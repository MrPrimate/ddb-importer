import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature, removeItemCasts, removeItemSpellListEntries } from "./_ItemActivities";
import { actionActivation, activityDuration, activityTransform, transformProfile, transformSettings } from "../data/ActivityShapes";

/**
 * Ferguson's Talons (The Pugilist Class): DDB's +2, Darkvision 60 feet and 9 charges. Feline Form is
 * Polymorph on yourself into a Cat only: a transform with the Cat as its one form, under Polymorph's
 * rules (Concentration up to an hour, the form's Hit Points as Temporary Hit Points), in place of DDB's
 * Polymorph cast, which spent a charge. Nine Lives spends a charge to succeed on a failed Death Saving
 * Throw; the charges never return.
 */
export default class FergusonsTalons extends DDBEnricherData {

  // the 2024 Cat
  static CAT = "Cat#4775808";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Feline Form", DDBEnricherData.ACTIVITY_TYPES.TRANSFORM, {
        data: {
          duration: activityDuration({ units: "hour", value: "1", concentration: true }),
          transform: activityTransform({ customize: true, mode: "", preset: "polymorph" }),
          settings: transformSettings({
            effects: ["origin", "otherOrigin", "spell"],
            keep: ["bio", "type", "hp"],
            tempFormula: "@source.attributes.hp.max",
            preset: "polymorph",
            transformTokens: true,
          }),
          profiles: [transformProfile({
            cr: "",
            minLevel: null,
            maxLevel: null,
            movement: [],
            name: FergusonsTalons.CAT,
            sizes: [],
            types: [],
            uuid: "",
          })],
        } as Partial<I5eActivity>,
      }, {
        activationOverride: actionActivation("While holding the weapon, cast Polymorph from it targeting only yourself: the only form you can take is a Cat"),
      }),
      itemFeature("Nine Lives", {
        condition: "While holding the weapon, you fail a Death Saving Throw: succeed on it instead (no action required). The weapon loses this property when it has no charges",
        charges: "1",
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    removeItemCasts(this.data as { system?: { activities?: Record<string, I5eActivity> } }, ["Polymorph"]);
    removeItemSpellListEntries(this, ["Polymorph"]);
  }

}
