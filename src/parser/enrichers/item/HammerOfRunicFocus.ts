import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Hammer of Runic Focus (The Book of Many Things): 3 charges (1d3 at dawn, DDB's). Rune Circle, a
 * bonus action for a charge: a 15-foot-radius circle of runes for a minute (until you make another or
 * dismiss it as a bonus action); while you are inside it, +3 to attack and damage rolls with the
 * hammer (a disabled enchantment on the hammer to enable while inside).
 */
export default class HammerOfRunicFocus extends DDBEnricherData {

  /** The parse gave the hammer's attack the rune circle's minute. */
  override get activity(): IDDBActivityData {
    return { data: { duration: instantDuration() } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Rune Circle", {
        activationType: "bonus",
        condition: "Slam the hammer on the ground: a 15-foot-radius circle of runes centred on the point of impact; enable Runic Focus while you are inside it",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [weaponDamageEnchantment("Runic Focus", [
      DDBEnricherData.ChangeHelper.ruleBonusChange("attack", "3", { conditions: [DDBEnricherData.ChangeHelper.WEAPON_ATTACK_FILTER, { k: "item.attuned", o: "exact", v: true }] }),
      weaponDamageBonus(this, "3"),
    ], { disabled: true, description: "+3 to attack and damage rolls with the hammer while you are inside its rune circle. Enable it while inside." })];
  }

}
