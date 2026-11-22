import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";

/**
 * Grim Hollow Free Sword Mercenary's Will. Resolute gives Advantage on saving throws that would
 * apply a condition: with AC5e, a save whose triggering activity applies any condition
 * (`riderStatuses`). Hold the Ground is DDB's reaction. Extends Generic so DDB's action still
 * builds on the feat.
 */
export default class FreeSwordMercenarysWill extends Generic {

  static get CONDITION_SAVE(): string {
    const statuses = [...new Set(DICTIONARY.conditions.filter((condition) => condition.ddbType !== null).map((condition) => condition.foundry))];
    return statuses.map((status) => `riderStatuses.${status}`).join(" || ");
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Resolute",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(FreeSwordMercenarysWill.CONDITION_SAVE, 20, "flags.automated-conditions-5e.save.advantage"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "You have Advantage on saving throws that would apply a condition.",
        },
      },
    ];
  }

}
