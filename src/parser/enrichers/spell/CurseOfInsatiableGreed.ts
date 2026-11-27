import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowCurse from "./_GrimHollowCurse";

/**
 * A Grim Hollow staged curse: see the shared base for the shape. A failed save also stops the
 * target for a minute; the 5 feet of Speed it regains each turn is by hand.
 */
export default class CurseOfInsatiableGreed extends GrimHollowCurse {

  get saveAbility(): string {
    return "wis";
  }

  get failDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(6, 10, "cold");
  }

  get successDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(4, 10, "cold");
  }

  get trigger(): string {
    return "the next time you finish a Short or Long Rest, you notice a valued item is lost";
  }

  get culmination(): string {
    return "a Verminous Abomination";
  }

  override get failEffects(): GrimHollowCurse["failEffects"] {
    return [{
      name: "Curse of Insatiable Greed: Rooted",
      durationSeconds: 60,
      description: "Your Speed is 0. At the end of each turn it increases by 5 feet, up to your normal Speed.",
      changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0")],
    }];
  }

  get stages(): GrimHollowCurse["stages"] {
    return [
      {
        name: "Curse of Insatiable Greed: Stage 1",
        description: "You are compelled to steal trinkets.",
      },
      {
        name: "Curse of Insatiable Greed: Stage 2",
        description: "You stash your stolen trinkets in a secret place and grow anxious when away from it for long. You have Disadvantage on Wisdom ability checks and saving throws.",
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange("wis"),
          DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("wis"),
        ],
      },
      {
        name: "Curse of Insatiable Greed: Stage 3",
        description: "You are driven to turn your hoard into a labyrinth of treasure and want to stay in this lair. You can't take Reactions.",
        midiChanges: [DDBEnricherData.ChangeHelper.midiNoReactionsChange()],
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eNoReactionsChange()],
      },
    ];
  }

}
