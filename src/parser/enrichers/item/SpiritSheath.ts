import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivityId } from "./_ItemActivities";
import { actionActivation, attackPatch, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Spirit Sheath (The Griffon's Saddlebag: Book Two), a +1 scimitar (DDB's) for a creature with Wisdom
 * 13 or higher, proficient while attuned (by hand). Its attacks can use your Wisdom modifier for both
 * the attack and damage rolls (Wisdom Strike, beside the ordinary attack, hidden until attuned). Once
 * per dawn a bonus action casts spiritual weapon (DDB's cast with the printed +7 spell attack; its +4
 * damage modifier by hand).
 */
export default class SpiritSheath extends DDBEnricherData {

  static WISDOM = "Wisdom Strike";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [{
      init: { name: SpiritSheath.WISDOM, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: itemActivityId(SpiritSheath.WISDOM) },
      build: {
        generateAttack: true,
        generateDamage: true,
        generateActivation: true,
        generateConsumption: false,
        includeBaseDamage: true,
        activationOverride: actionActivation("Use your Wisdom modifier for both the attack and damage rolls"),
        noeffect: true,
      },
      overrides: {
        noConsumeTargets: true,
        noeffect: true,
        allowCritical: true,
        requireMagic: true,
        data: {
          attack: attackPatch({ ability: "wis", type: "melee", classification: "weapon" }),
          damage: damagePatch({ includeBase: true, parts: [] }),
          duration: instantDuration(),
        },
      },
    }];
  }

}
