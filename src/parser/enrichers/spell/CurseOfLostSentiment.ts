import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowCurse from "./_GrimHollowCurse";

/**
 * A Grim Hollow staged curse: see the shared base for the shape. Either save result also takes the
 * target out of its next turn: Stunned on a failure, Incapacitated on a success, both to the end of
 * its next turn. Stage 3's lost Bonus Actions are text.
 */
export default class CurseOfLostSentiment extends GrimHollowCurse {

  get saveAbility(): string {
    return "int";
  }

  get failDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(6, 10, "force");
  }

  get successDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(3, 10, "force");
  }

  get trigger(): string {
    return "the next time you finish a Long Rest, you suffer nightmarish visions of being abandoned";
  }

  get culmination(): string {
    return "a Dream Whisperer";
  }

  override get failEffects(): GrimHollowCurse["failEffects"] {
    return [{
      name: "Curse of Lost Sentiment: Stunned",
      statuses: ["Stunned"],
      expiry: "targetEnd",
      description: "You are Stunned until the end of your next turn.",
    }];
  }

  override get successEffects(): GrimHollowCurse["successEffects"] {
    return [{
      name: "Curse of Lost Sentiment: Incapacitated",
      statuses: ["Incapacitated"],
      expiry: "targetEnd",
      description: "You are Incapacitated until the end of your next turn.",
    }];
  }

  get stages(): GrimHollowCurse["stages"] {
    return [
      {
        name: "Curse of Lost Sentiment: Stage 1",
        description: "You forget recent events and the names of acquaintances.",
      },
      {
        name: "Curse of Lost Sentiment: Stage 2",
        description: "You forget all but your closest companions and have delusions of hidden threats. You have Disadvantage on Intelligence ability checks and saving throws.",
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange("int"),
          DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("int"),
        ],
      },
      {
        name: "Curse of Lost Sentiment: Stage 3",
        description: "You forget your companions, your identity and your goals, and will do anything to uncover a conspiracy only you can stop. You can't take Bonus Actions.",
      },
    ];
  }

}
