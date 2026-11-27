import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowCurse from "./_GrimHollowCurse";

/**
 * A Grim Hollow staged curse: see the shared base for the shape. The failed save deals DDB's 7d10
 * (its text says 6d10). The minute without healing after a success, Stage 2's lost Concentration
 * and Stage 3's healing limit are text.
 */
export default class CurseOfFoulBlight extends GrimHollowCurse {

  get saveAbility(): string {
    return "cha";
  }

  get failDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(7, 10, "necrotic");
  }

  get successDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(3, 10, "necrotic");
  }

  get trigger(): string {
    return "the next time you search your garments or equipment, you find them infested with insects";
  }

  get culmination(): string {
    return "a Plague Carrion";
  }

  override get successEffects(): GrimHollowCurse["successEffects"] {
    return [{
      name: "Curse of Foul Blight: Festering",
      durationSeconds: 60,
      description: "You can't gain Temporary Hit Points or regain Hit Points.",
    }];
  }

  get stages(): GrimHollowCurse["stages"] {
    return [
      {
        name: "Curse of Foul Blight: Stage 1",
        description: "You have a minor cough, breaking into a coughing fit whenever you speak more than a few words.",
      },
      {
        name: "Curse of Foul Blight: Stage 2",
        description: "Food and drink spoil, jewelry tarnishes and wood rots within 10 feet of you. You have Disadvantage on Charisma ability checks and saving throws, and can't maintain Concentration.",
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange("cha"),
          DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("cha"),
        ],
      },
      {
        name: "Curse of Foul Blight: Stage 3",
        description: "Your skin is riddled with pockmarks and lesions and insects infest your clothes. You can't regain Hit Points except by spending Hit Point Dice after a Short or Long Rest.",
      },
    ];
  }

}
