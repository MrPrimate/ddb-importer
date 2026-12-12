import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, removeItemCasts, removeItemSpellListEntries } from "./_ItemActivities";
import { actionActivation, activityDuration, activityTransform, feetRange, limitedUses, targetPatch, templatePatch, transformSettings } from "../data/ActivityShapes";

/**
 * Rod of the Pack Master (Grim Hollow Campaign Guide): once per dawn a Magic action casts Polymorph
 * on any number of willing Humanoids you can see within 30 feet, each becoming a Black Bear or a
 * Wolf and keeping its Intelligence, Wisdom and Charisma, for 24 hours with no Concentration: a
 * transform of the selected tokens with both 2024 forms, in place of DDB's Polymorph cast. A Magic
 * action ends it early for any number of them.
 */
export default class RodOfThePackMaster extends DDBEnricherData {

  static FORMS = ["Black Bear#4775804", "Wolf#4775850"];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Pack Form", DDBEnricherData.ACTIVITY_TYPES.TRANSFORM, {
        addActivityConsume: true,
        noConsumeTargets: false,
        data: {
          uses: limitedUses({ max: "1", period: "dawn" }),
          duration: activityDuration({ units: "hour", value: "24", concentration: false }),
          range: feetRange("30"),
          target: targetPatch({
            type: "willing",
            count: "",
            choice: true,
            special: "Any number of willing Humanoids you can see",
            template: templatePatch({ type: "" }),
            override: true,
          }),
          transform: activityTransform({ customize: true, mode: "", preset: "polymorph" }),
          settings: transformSettings({
            effects: ["origin", "otherOrigin", "spell"],
            keep: ["bio", "type", "hp", "mental"],
            tempFormula: "@source.attributes.hp.max",
            preset: "polymorph",
            transformTokens: true,
          }),
          profiles: RodOfThePackMaster.FORMS.map((name) => ({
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
      }, {
        activationOverride: actionActivation("Cast Polymorph on any number of willing Humanoids you can see within 30 feet: each becomes a Black Bear or a Wolf and keeps its Intelligence, Wisdom, and Charisma scores. No Concentration. Select the tokens taking one form and transform them from the card; for the other form, use Pack Form again without spending its use. Revert each by hand after 24 hours or when you end it (a Magic action)"),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    removeItemCasts(this.data as { system?: { activities?: Record<string, I5eActivity> } }, ["Polymorph"]);
    removeItemSpellListEntries(this, ["Polymorph"]);
  }

}
