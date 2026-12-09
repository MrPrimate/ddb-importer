import { DICTIONARY } from "../../../config/_module";
import utils from "../../../lib/Utils";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Unified Might (Obojima: Tales from the Tall Grass): for 1 hour two ability scores of your choice
 * become 25. Drink offers one effect per ability; apply the two chosen (Midi-QOL's effect picker
 * takes one at a time).
 */
export default class UnifiedMight extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "1", units: "hour", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return DICTIONARY.actor.abilities.map((ability) => {
      const label = utils.capitalize(ability.long);
      return {
        name: `Unified Might: ${label}`,
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("25", 20, `system.abilities.${ability.value}.value`)],
        options: { transfer: false, durationSeconds: 3600, description: `Your ${label} score is 25 for 1 hour.` },
      };
    });
  }

}
