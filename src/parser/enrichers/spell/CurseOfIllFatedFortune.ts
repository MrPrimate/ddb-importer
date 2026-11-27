import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowCurse from "./_GrimHollowCurse";

/**
 * A Grim Hollow staged curse: see the shared base for the shape. A success gives Disadvantage on the
 * next D20 Test within a minute (DAE ends it after the test; without DAE, remove it by hand). Stage
 * 3's Prone after a missed attack is text.
 */
export default class CurseOfIllFatedFortune extends GrimHollowCurse {

  get saveAbility(): string {
    return "dex";
  }

  get failDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(7, 10, "thunder");
  }

  get successDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(3, 10, "thunder");
  }

  get trigger(): string {
    return "the next time you walk through a doorway, you stub your toe or bash your head";
  }

  get culmination(): string {
    return "a Herald of Calamity";
  }

  override get successEffects(): GrimHollowCurse["successEffects"] {
    return [{
      name: "Curse of Ill-Fated Fortune: Bad Luck",
      durationSeconds: 60,
      description: "You have Disadvantage on the first D20 Test you make; the effect then ends.",
      daeSpecialDurations: ["1Attack", "isCheck", "isSkill", "isSave", "isInitiative"],
      changes: [DDBEnricherData.ChangeHelper.ruleDisadvantageChange("d20")],
    }];
  }

  get stages(): GrimHollowCurse["stages"] {
    return [
      {
        name: "Curse of Ill-Fated Fortune: Stage 1",
        description: "You fall victim to minor inconveniences and bad luck: shops close as you arrive and your equipment breaks at awkward moments.",
      },
      {
        name: "Curse of Ill-Fated Fortune: Stage 2",
        description: "Harmless setbacks turn dangerous around you. You have Disadvantage on Dexterity ability checks and saving throws.",
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange("dex"),
          DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("dex"),
        ],
      },
      {
        name: "Curse of Ill-Fated Fortune: Stage 3",
        description: "Even simple tasks become life-threatening. You have Disadvantage on Initiative rolls, your Speed is 10 feet, and you have the Prone condition if you miss with an attack roll.",
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageInitiativeChange(),
          ...DDBEnricherData.ChangeHelper.speedCapChanges(10),
        ],
      },
    ];
  }

}
