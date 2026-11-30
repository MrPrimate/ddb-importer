import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Potion of Aqueous Form (Mythic Odysseys of Theros): for 10 minutes the drinker becomes a pool of
 * water with a 30-foot swimming speed, resistance to nonmagical damage (read as bludgeoning,
 * piercing and slashing) and Advantage on Strength, Dexterity and Constitution saves. The resistance
 * carries no magical bypass: dnd5e's bypass is actor-wide, so it would also strip the drinker's
 * other physical resistances (rage) against magical attacks; the nonmagical limit is in the
 * description instead. It can't talk, attack, cast spells or activate magic items, and the form
 * ends early if it is incapacitated or dies; those are text. The parsed drink is kept.
 */
export default class PotionOfAqueousForm extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Aqueous Form",
        options: {
          transfer: false,
          durationSeconds: 600,
          description: "A pool of water. Your resistance to bludgeoning, piercing and slashing damage applies to nonmagical damage only. You can move through other liquids, enter and occupy another creature's space, pass through even Tiny openings and extinguish nonmagical flames in any space you enter. You can't talk, attack, cast spells or activate magic items. Ends early if you are incapacitated or die.",
        },
        changes: [
          helper.upgradeChange(30, 20, "system.attributes.movement.speeds.swim"),
          helper.damageResistanceChange("bludgeoning"),
          helper.damageResistanceChange("piercing"),
          helper.damageResistanceChange("slashing"),
          helper.advantageAbilitySaveChange("str"),
          helper.advantageAbilitySaveChange("dex"),
          helper.advantageAbilitySaveChange("con"),
        ],
      },
    ];
  }

}
