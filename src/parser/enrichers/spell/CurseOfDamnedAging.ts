import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowCurse from "./_GrimHollowCurse";

/**
 * A Grim Hollow staged curse: see the shared base for the shape. A successful save gives one
 * Vulnerability for a minute, chosen at casting, so there is one effect per damage type. Stage 2's
 * limit on Hit Point Dice spent after a rest is text.
 */
export default class CurseOfDamnedAging extends GrimHollowCurse {

  get saveAbility(): string {
    return "str";
  }

  get failDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(6, 10, "necrotic");
  }

  get successDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(2, 10, "necrotic");
  }

  get trigger(): string {
    return "the next time you finish a Long Rest, you find new wrinkles, grey hairs or spots";
  }

  get culmination(): string {
    return "a Body Snatcher";
  }

  override get successEffects(): GrimHollowCurse["successEffects"] {
    return ["Bludgeoning", "Piercing", "Slashing"].map((type) => ({
      name: `Curse of Damned Aging: ${type} Vulnerability`,
      durationSeconds: 60,
      description: `You have Vulnerability to ${type} damage.`,
      changes: [DDBEnricherData.ChangeHelper.damageVulnerabilityChange(type.toLowerCase())],
    }));
  }

  get stages(): GrimHollowCurse["stages"] {
    return [
      {
        name: "Curse of Damned Aging: Stage 1",
        description: "You are compelled to rest whenever you can, becoming lethargic and lazy.",
      },
      {
        name: "Curse of Damned Aging: Stage 2",
        description: "You become feeble. After a Short or Long Rest, you can spend only 25 percent of your Hit Point Dice (round up) to regain Hit Points.",
      },
      {
        name: "Curse of Damned Aging: Stage 3",
        description: "You age rapidly and become decrepit. You have Disadvantage on Strength, Dexterity and Constitution saving throws.",
        changes: ["str", "dex", "con"].map((ability) => DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange(ability)),
      },
    ];
  }

}
