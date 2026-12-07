import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks,
  dropCastFallbacks,
  itemHeal,
  optinSaveAdvantage,
  ownUseCastFallbacks,
  setItemCastDetails,
} from "./_ItemActivities";

const HEALING_WORD = "At level 2. The healing adds a +5 spellcasting ability modifier, not yours (by hand)";

/**
 * Galea of the Soulfire Phoenix (The Griffon's Saddlebag: Book One): an artifact helm granting Fire
 * Resistance (DDB's effect) whose harmless flames shed Bright Light in 20 feet and Dim Light 20 feet
 * beyond while you're in combat (a light effect to enable). Fiery Spirit: Advantage on saves to avoid
 * or end Charmed and Frightened (an AC5e opt-in, or a toggle), shared with allies in the Bright Light,
 * and a 19 or 20 on a Death Saving Throw regains 1 Hit Point (text). Ignite: once per dawn a Bonus
 * Action casts fire shield (warm only) with wings giving a Fly Speed of 30 feet (Flaming Wings). 7
 * charges, 1d4 + 3 back at dawn (DDB's), cast death ward (3), flame strike (4) or healing word at level
 * 2 (1), save DC 18. From the Ashes: at 0 Hit Points, a Reaction drops you to 1 Hit Point instead and
 * you regain 14 (From the Ashes: Healing); each creature within 10 feet makes a DC 18 Dexterity save,
 * 4d10 Fire damage, half on a success. It can't be used again until 2 days have passed: two uses of
 * its own, both spent per use, one back each day.
 */
export default class GaleaOfTheSoulfirePhoenix extends DDBEnricherData {

  static ASHES = "From the Ashes";

  static WINGS = "Flaming Wings";

  static CHARGE_SPELLS = [
    { spell: "Death Ward", charges: 3 },
    { spell: "Flame Strike", charges: 4, dc: 18 },
    { spell: "Healing Word", charges: 1, activationType: "bonus" as TActivationCost, activationValue: 1, condition: HEALING_WORD },
  ];

  static IGNITE = [{
    spell: "Fire Shield",
    activation: { type: "bonus" as TActivationCost, value: 1, condition: "Warm shield only: flaming wings give you a Fly Speed of 30 feet for the spell's duration" },
  }];

  override get activity(): IDDBActivityData {
    return {
      name: GaleaOfTheSoulfirePhoenix.ASHES,
      activationType: "reaction",
      activationCondition: "You are reduced to 0 Hit Points but not killed outright: drop to 1 Hit Point instead, regain 14 Hit Points (From the Ashes: Healing), and fly up to 60 feet to an unoccupied space without provoking Opportunity Attacks",
      overrideActivation: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      activityConsumeValue: "2",
      targetType: "creature",
      overrideTarget: true,
      data: {
        uses: { spent: 0, max: "2", recovery: [{ period: "day", type: "formula", formula: "1" }] },
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false },
          template: { type: "radius", size: "10", count: "1", contiguous: false, units: "ft" },
        },
        damage: { onSave: "half" },
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal(`${GaleaOfTheSoulfirePhoenix.ASHES}: Healing`, DDBEnricherData.basicDamagePart({ bonus: "14", types: ["healing"] }), {
        condition: "After From the Ashes drops you to 1 Hit Point instead of 0",
        selfTarget: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      ...castFallbacks(GaleaOfTheSoulfirePhoenix.CHARGE_SPELLS),
      ...ownUseCastFallbacks(GaleaOfTheSoulfirePhoenix.IGNITE),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      ...optinSaveAdvantage(
        "Galea of the Soulfire Phoenix: Fiery Spirit",
        "Saving throw to avoid or end the Charmed or Frightened condition",
        "Advantage on saving throws to avoid or end the Charmed and Frightened conditions, for you and your allies within the helmet's Bright Light. A 19 or 20 on a Death Saving Throw regains 1 Hit Point.",
      ),
      {
        name: "Galea of the Soulfire Phoenix: Flames",
        options: { transfer: true, disabled: true, description: "While you're in combat, harmless flames shed Bright Light in a 20-foot radius and Dim Light for an additional 20 feet." },
        tokenChanges: [
          helper.upgradeChange(20, 20, "token.light.bright"),
          helper.upgradeChange(40, 20, "token.light.dim"),
        ],
      },
      {
        name: `Galea of the Soulfire Phoenix: ${GaleaOfTheSoulfirePhoenix.WINGS}`,
        changes: [helper.upgradeChange(30, 20, "system.attributes.movement.speeds.fly")],
        options: { transfer: true, disabled: true, description: "While Ignite's fire shield lasts, flaming wings give you a Fly Speed of 30 feet." },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Death Ward": { dc: 18 },
      "Flame Strike": { dc: 18 },
      "Healing Word": {
        dc: 18,
        level: 2,
        activation: { type: "bonus", value: 1, condition: HEALING_WORD },
      },
      "Fire Shield": { dc: 18, activation: { type: "bonus", value: 1, condition: "Warm shield only" } },
    });
    // DDB ships fire shield with its own dawn use, so the fallback only stands in for a missing spell
    dropCastFallbacks(this, [...GaleaOfTheSoulfirePhoenix.CHARGE_SPELLS, ...GaleaOfTheSoulfirePhoenix.IGNITE].map((cast) => cast.spell));
  }

}
