import DDBEnricherData from "../data/DDBEnricherData";

/**
 * LotR Strength of Will: advantage on Charisma saving throws plus a bonus equal to your Wisdom
 * modifier, minimum +1. DDB's bonus modifier carries only the Wisdom stat, which loses the minimum,
 * so the generated effect is replaced.
 */
export default class StrengthOfWill extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Strength of Will",
        options: {
          transfer: true,
        },
        changes: [
          DDBEnricherData.ChangeHelper.abilitySaveRollModeChange("cha", DDBEnricherData.ChangeHelper.ADVANTAGE),
          DDBEnricherData.ChangeHelper.unsignedAddChange("+ max(1, @abilities.wis.mod)", 20, "system.abilities.cha.save.roll.bonus"),
        ],
      },
    ];
  }

}
