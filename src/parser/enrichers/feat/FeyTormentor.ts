import DDBEnricherData from "../data/DDBEnricherData";
import { chosenAbility } from "./_ChosenAbility";
import { activitySave, durationPatch, rangePatch } from "../data/ActivityShapes";

const ABILITIES = [
  { key: "int", label: /intelligence/i, name: "Intelligence" },
  { key: "wis", label: /wisdom/i, name: "Wisdom" },
  { key: "cha", label: /charisma/i, name: "Charisma" },
];

/**
 * D&D Beyond Drops Fey Tormentor. Faerie Time Warp: a Bonus Action, up to three creatures within 60
 * feet make a Wisdom save (DC from the ability the feat increased) or take -10 Speed and -2 AC until
 * the end of your next turn, once per Long Rest (the feat's use). Without a recorded pick there is
 * one save per ability. Hag's Hex (Hex, and Bestow Curse from level 5) is DDB's spell grant.
 */
export default class FeyTormentor extends DDBEnricherData {

  get #chosen(): typeof ABILITIES[number] | null {
    return chosenAbility(this, ABILITIES);
  }

  #save(ability: typeof ABILITIES[number]): IDDBActivityData["data"] {
    return { save: activitySave({ ability: ["wis"], calculation: ability.key }) };
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    const ability = this.#chosen ?? ABILITIES[0];
    return {
      name: this.#chosen ? "Faerie Time Warp" : `Faerie Time Warp (${ability.name})`,
      activationType: "bonus",
      addItemConsume: true,
      targetType: "creature",
      targetCount: "3",
      data: {
        ...this.#save(ability),
        range: rangePatch({ units: "ft", value: "60", override: true }),
        duration: durationPatch({ units: "spec", special: "Until the end of your next turn", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.#chosen) return [];
    return ABILITIES.slice(1).map((ability) => ({
      duplicate: true,
      overrides: {
        name: `Faerie Time Warp (${ability.name})`,
        data: this.#save(ability),
      },
    }));
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Faerie Time Warp",
        activityTypesMatch: ["save"],
        options: {
          expiry: "sourceEnd",
          description: "Speed reduced by 10 feet and -2 to AC until the end of the Fey Tormentor's next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("-10", 20),
          DDBEnricherData.ChangeHelper.signedAddChange("-2", 20, "system.attributes.ac.bonus"),
        ],
      },
    ];
  }

}
