import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Voidwalker Armor (The Book of Many Things): a bonus action, for the armor's use per dawn, summons an
 * immune projection of you within 30 feet until the end of your turn; you can attack and cast as if
 * standing in its space (Project Yourself). Curse: each time you finish a long rest while cursed, a
 * DC 11 Charisma save or your soul is trapped elsewhere (Soul Drawn Away). The parse made the bonus
 * action this save.
 */
export default class VoidwalkerArmor extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      name: "Project Yourself",
      activationType: "bonus",
      activationCondition: "While wearing the armor: a translucent copy of you, immune to all damage and conditions, in an unoccupied space; attacks and spells with a range other than self can be made from its space",
      addItemConsume: true,
      targetType: "space",
      noTemplate: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: { value: "", units: "spec", special: "Until the end of your turn", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Soul Drawn Away", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "longRest",
        condition: "Cursed, when you finish a long rest: on a failure your soul is trapped in an object on another plane (the DM's choice)",
        save: { ability: ["cha"], formula: "11" },
        selfTarget: true,
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"] },
      }),
    ];
  }

}
