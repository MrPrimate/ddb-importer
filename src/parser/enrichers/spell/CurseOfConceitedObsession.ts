import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowCurse from "./_GrimHollowCurse";

/** A Grim Hollow staged curse: see the shared base for the shape. */
export default class CurseOfConceitedObsession extends GrimHollowCurse {

  get saveAbility(): string {
    return "cha";
  }

  get failDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(8, 10, "psychic");
  }

  get successDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(4, 6, "psychic");
  }

  override get successTurnDamage(): I5eDamagePart | null {
    return GrimHollowCurse.damage(1, 6, "psychic");
  }

  get trigger(): string {
    return "the next time you look into a mirror or reflective surface, it cracks or distorts";
  }

  get culmination(): string {
    return "a Weeping Willow";
  }

  override get successEffects(): GrimHollowCurse["successEffects"] {
    return [{
      name: "Curse of Conceited Obsession: Psychic Torment",
      durationSeconds: 60,
      description: "You take 1d6 Psychic damage at the start of each of your turns.",
      midiChanges: [
        DDBEnricherData.ChangeHelper.overrideChange(`label=${this.data.name} (Start of Turn),turn=start,damageRoll=1d6,damageType=psychic,killAnim=true`, 20, "flags.midi-qol.OverTime"),
      ],
    }];
  }

  get stages(): GrimHollowCurse["stages"] {
    return [
      {
        name: "Curse of Conceited Obsession: Stage 1",
        description: "You are compelled to stop and admire yourself whenever you see your reflection, and constantly fuss over your appearance.",
      },
      {
        name: "Curse of Conceited Obsession: Stage 2",
        description: "You look for your reflection wherever you go, even in your foes' eyes. Attack rolls against you have Advantage.",
        midiChanges: [DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
      },
      {
        name: "Curse of Conceited Obsession: Stage 3",
        description: "You are driven to a place where you can see your reflection from many angles and compelled to stay there. You have Disadvantage on attack rolls.",
        changes: [DDBEnricherData.ChangeHelper.ruleDisadvantageChange("attack")],
      },
    ];
  }

}
