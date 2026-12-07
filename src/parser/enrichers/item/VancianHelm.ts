import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";

/**
 * Vancian Helm (The Griffon's Saddlebag: Book One): DDB's +1 to Armor Class while worn. Any creature can
 * cast a level 1 to 4 spell into it by touching it (Store a Spell, in place of DDB's damage activity),
 * and the wearer can cast the stored spell with the original caster's slot level, save DC, attack bonus
 * and ability (Cast the Stored Spell). A level 5+ spell cast into it while worn is lost and deals you 2d6
 * Psychic damage (Overload).
 */
export default class VancianHelm extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Store a Spell",
      activationType: "special",
      activationCondition: "A creature casts a level 1 through 4 spell into the helm by touching it as the spell is cast. It holds one spell; a new one replaces it",
      overrideActivation: true,
      removeDamageParts: true,
      noConsumeTargets: true,
      noeffect: true,
      // any creature can store a spell, and an overload happens whether or not you are attuned
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
        visibility: { requireMagic: false },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Cast the Stored Spell", {
        activationType: "action",
        condition: "While wearing the helm: cast the stored spell using the original caster's slot level, spell save DC, spell attack bonus and spellcasting ability, at the spell's own casting time. The spell is then lost",
      }),
      itemProperty("Overload", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "A level 5+ spell is cast into the helm while you wear it: the spell is lost with no effect and its slot is expended",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["psychic"] })],
        selfTarget: true,
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true }, visibility: { requireMagic: false } },
      }),
    ];
  }

}
