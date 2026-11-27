import GrimHollowCurse from "./_GrimHollowCurse";

/**
 * A Grim Hollow staged curse: see the shared base for the shape. A failed save also Blinds for a
 * minute. Stage 2's lost Short Rest benefits and Stage 3's Disadvantage after a failed D20 Test are
 * text.
 */
export default class CurseOfFastidiousPride extends GrimHollowCurse {

  get saveAbility(): string {
    return "int";
  }

  get failDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(4, 10, "psychic");
  }

  get successDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(2, 10, "psychic");
  }

  get trigger(): string {
    return "the next time you hear your name spoken, the speaker sounds derisive whatever their tone";
  }

  get culmination(): string {
    return "a Mind Siphon";
  }

  override get failEffects(): GrimHollowCurse["failEffects"] {
    return [{
      name: "Curse of Fastidious Pride: Blinded",
      statuses: ["Blinded"],
      durationSeconds: 60,
      description: "You are Blinded for 1 minute.",
    }];
  }

  get stages(): GrimHollowCurse["stages"] {
    return [
      {
        name: "Curse of Fastidious Pride: Stage 1",
        description: "You hear veiled insults everywhere and believe everyone is jealous of your brilliance and talent.",
      },
      {
        name: "Curse of Fastidious Pride: Stage 2",
        description: "You feel restless unless you are working towards a goal, and gain no benefit from Short Rests.",
      },
      {
        name: "Curse of Fastidious Pride: Stage 3",
        description: "You believe everyone is conspiring to bring about your downfall. Whenever you fail a D20 Test, you have Disadvantage on the next D20 Test you make.",
      },
    ];
  }

}
