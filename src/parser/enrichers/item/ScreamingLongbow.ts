import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import {
  itemProperty, noExtraAttackDamage, offMidiHitPath, unrestrictedDamageFormulas, weaponDamageBonus, weaponDamageEnchantment,
} from "./_ItemActivities";
import { activityDuration, activityTemplate, specialRange } from "../data/ActivityShapes";

/**
 * Screaming Longbow (The Griffon's Saddlebag: Book One): once attuned, its hits deal an extra 2d4
 * Thunder damage (Howling Arrows, an attunement-gated damage enchantment in place of DDB's part on the
 * attack). On a 20 the target and each creature within 5 feet of it make a DC 15 Constitution save or
 * are Deafened for 1 minute (Deafening Howl, DDB's save with one Deafened effect for a failure).
 */
export default class ScreamingLongbow extends WeaponProperties {

  static HOWL = "Deafening Howl";

  override get activity(): IDDBActivityData {
    return { ...noExtraAttackDamage(), noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemProperty(ScreamingLongbow.HOWL, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You roll a 20 on the d20 for an attack roll with the longbow: the target and each creature within 5 feet of it. Apply Deafened only on a failure",
        save: { ability: ["con"], dc: "15" },
        template: activityTemplate({ type: "radius", size: "5" }),
        range: specialRange("Centered on the target"),
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const dice = unrestrictedDamageFormulas(this);
    return [
      weaponDamageEnchantment(
        "Screaming Longbow: Howling Arrows",
        (dice.length > 0 ? dice : ["2d4[thunder]"]).map((formula) => weaponDamageBonus(this, formula)),
        { description: "While you are attuned to it, arrows fired from the longbow deal an extra 2d4 Thunder damage on a hit." },
      ),
      {
        name: "Screaming Longbow: Deafened",
        activityMatch: ScreamingLongbow.HOWL,
        statuses: ["Deafened"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Deafened for 1 minute by the arrow's howl.",
        },
      },
    ];
  }

}
