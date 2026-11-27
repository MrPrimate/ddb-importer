import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowCurse from "./_GrimHollowCurse";

/**
 * A Grim Hollow staged curse: see the shared base for the shape. Either save result also Poisons:
 * for a minute on a failure, to the end of the target's next turn on a success. Stage 2 lowers a
 * character's Hit Point maximum by its level, and Stage 3's loss of Advantage is AC5e only.
 */
export default class CurseOfRavenousHunger extends GrimHollowCurse {

  get saveAbility(): string {
    return "con";
  }

  get failDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(4, 10, "poison");
  }

  get successDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(2, 10, "poison");
  }

  get trigger(): string {
    return "the next time you eat a meal, you bite your tongue and your mouth fills with blood";
  }

  get culmination(): string {
    return "a Bloated Gastromorph";
  }

  override get failEffects(): GrimHollowCurse["failEffects"] {
    return [{
      // not DDB's name: its import carries two effects called "...: Poisoned"
      name: "Curse of Ravenous Hunger: Famished",
      statuses: ["Poisoned"],
      durationSeconds: 60,
      description: "You are Poisoned for 1 minute.",
    }];
  }

  override get successEffects(): GrimHollowCurse["successEffects"] {
    return [{
      name: "Curse of Ravenous Hunger: Hunger Pangs",
      statuses: ["Poisoned"],
      expiry: "targetEnd",
      description: "You are Poisoned until the end of your next turn.",
    }];
  }

  get stages(): GrimHollowCurse["stages"] {
    return [
      {
        name: "Curse of Ravenous Hunger: Stage 1",
        description: "You are gripped by an insatiable appetite.",
      },
      {
        name: "Curse of Ravenous Hunger: Stage 2",
        description: "You are compelled to eat coins, flowers, glass and dirt. You have Disadvantage on Constitution saving throws, and your Hit Point maximum decreases by your character level (or Hit Dice).",
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("con"),
          // a character's level; an NPC has none, so its Hit Dice reduction is by hand
          DDBEnricherData.ChangeHelper.unsignedAddChange("-@details.level", 20, "system.attributes.hp.bonuses.overall"),
        ],
      },
      {
        name: "Curse of Ravenous Hunger: Stage 3",
        description: "You are compelled to eat the flesh of Humanoids, and no other food satiates you. You can't have Advantage on D20 Tests.",
        // AC5e's d20 hook covers attacks, checks and saves; a quick Initiative roll goes through its own
        ac5eChanges: ["d20", "initiative"].map((hook) =>
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, `flags.automated-conditions-5e.${hook}.noAdvantage`),
        ),
      },
    ];
  }

}
