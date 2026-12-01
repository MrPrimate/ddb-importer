import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, itemUses, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Luba's Tarokka of Souls (Tasha's Cauldron of Everything), as the official copy: six divination
 * spells (save DC 18) each once per dawn, and Twist of Fate twice per dawn (the item's uses): a
 * creature within 15 feet gains Weal (Advantage) or Woe (Disadvantage) on attack rolls, ability
 * checks and saving throws for an hour, offered as two effects on the card. Each twist rolls a d100
 * on the Souls of the Tarokka table (Prisoners of Fate).
 */
export default class LubasTarokkaOfSouls extends DDBEnricherData {

  static SPELLS = [
    "Comprehend Languages",
    "Detect Evil and Good",
    "Detect Magic",
    "Detect Poison and Disease",
    "Locate Object",
    "Scrying",
  ];

  override get activity(): IDDBActivityData {
    return {
      name: "Twist of Fate",
      activationType: "action",
      activationCondition: "Draw a card and choose Weal or Woe for another creature you can see; then roll for Prisoners of Fate",
      addItemConsume: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: "15", units: "ft", special: "", override: true },
        duration: { value: "1", units: "hour", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemFeature("Prisoners of Fate", {
        condition: "Whenever you use Twist of Fate: on a high card (1-14) that card's soul escapes",
        roll: { formula: "1d100", name: "Souls of the Tarokka" },
      }),
      ...LubasTarokkaOfSouls.SPELLS
        .filter((spell) => !shipped.includes(spell))
        .map((spell) => itemCast(spell, { dc: 18, perPeriod: "dawn" })),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "2", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const abilities = ["str", "dex", "con", "int", "wis", "cha"];
    return [
      {
        name: "Weal",
        activityMatch: "Twist of Fate",
        // the activity's hour, which DAE does not fill in for an item
        options: { transfer: false, durationSeconds: 3600 },
        changes: [
          helper.advantageAttackChange(),
          // per ability: the actor-level check and save modes do nothing on an actor with no stored rolls.ability
          ...abilities.map((ability) => helper.advantageAbilityCheckChange(ability)),
          ...abilities.map((ability) => helper.advantageAbilitySaveChange(ability)),
          helper.advantageDeathSaveChange(),
          helper.concentrationRollModeChange(helper.ADVANTAGE),
        ],
      },
      {
        name: "Woe",
        activityMatch: "Twist of Fate",
        options: { transfer: false, durationSeconds: 3600 },
        changes: [
          helper.disadvantageAttackChange(),
          ...abilities.map((ability) => helper.disadvantageAbilityCheckChange(ability)),
          ...abilities.map((ability) => helper.disadvantageAbilitySaveChange(ability)),
          helper.disadvantageDeathSaveChange(),
          helper.concentrationRollModeChange(helper.DISADVANTAGE),
        ],
      },
    ];
  }

  /**
   * DDB can ship the spells spending the deck's Twist of Fate uses; each is its own daily use at DC 18,
   * cast as an action (scrying takes longer on its own).
   */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: LubasTarokkaOfSouls.SPELLS });
    setItemCastDetails(this.data, Object.fromEntries(LubasTarokkaOfSouls.SPELLS.map((spell) => [spell, { dc: 18, activation: { type: "action", value: 1, condition: "" } }])));
  }

}
