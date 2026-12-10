import { DICTIONARY } from "../../../config/_module";
import utils from "../../../lib/Utils";
import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Unified Might (Obojima: Tales from the Tall Grass): for 1 hour two ability scores of your choice
 * become 25. Drink offers one effect per ability; apply the two chosen. Midi-QOL would apply all six
 * linked effects, so its picker is on, and it applies one: the second comes from the card's tray.
 */
export default class UnifiedMight extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      activationCondition: "Apply two of the six effects; with Midi-QOL pick one in its dialog and apply the second from the card, or drag it from this item's Effects tab if the card has no tray",
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
        midiProperties: { chooseEffects: true },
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
