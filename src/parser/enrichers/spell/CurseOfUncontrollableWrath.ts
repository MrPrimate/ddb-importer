import GrimHollowCurse from "./_GrimHollowCurse";

/**
 * A Grim Hollow staged curse: see the shared base for the shape. A success gives Disadvantage on
 * attacks made with Reactions for a minute, and the stages take away rest benefits, all as text.
 */
export default class CurseOfUncontrollableWrath extends GrimHollowCurse {

  get saveAbility(): string {
    return "wis";
  }

  get failDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(8, 10, "psychic");
  }

  get successDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(4, 10, "psychic");
  }

  get trigger(): string {
    return "the next time you wield a weapon or Spellcasting Focus in battle, an old wound reopens";
  }

  get culmination(): string {
    return "an Avatar of Slaughter";
  }

  override get successEffects(): GrimHollowCurse["successEffects"] {
    return [{
      name: "Curse of Uncontrollable Wrath: Simmering Temper",
      durationSeconds: 60,
      description: "You have Disadvantage on attack rolls you make with Reactions.",
    }];
  }

  get stages(): GrimHollowCurse["stages"] {
    return [
      {
        name: "Curse of Uncontrollable Wrath: Stage 1",
        description: "You become easily agitated and aggressive.",
      },
      {
        name: "Curse of Uncontrollable Wrath: Stage 2",
        description: "You are obsessed with violence and your demeanor towards your allies sours. You gain no benefit from Short Rests.",
      },
      {
        name: "Curse of Uncontrollable Wrath: Stage 3",
        description: "You are driven to insatiable bloodlust and can't rest while there are enemies to slaughter. You gain no benefit from Short or Long Rests.",
      },
    ];
  }

}
