import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowCurse from "./_GrimHollowCurse";

/**
 * A Grim Hollow staged curse: see the shared base for the shape. Stage 2's Disadvantage in Bright
 * Light, its armor ban and Stage 3's lair-bound Vulnerability are text, since nothing can tell the
 * light or the lair.
 */
export default class CurseOfCrushingSensation extends GrimHollowCurse {

  get saveAbility(): string {
    return "con";
  }

  get failDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(8, 10, "thunder");
  }

  get successDamage(): I5eDamagePart {
    return GrimHollowCurse.damage(4, 6, "thunder");
  }

  override get successTurnDamage(): I5eDamagePart | null {
    return GrimHollowCurse.damage(1, 6, "thunder");
  }

  get trigger(): string {
    return "the next time you hear a loud noise, you get a crippling headache";
  }

  get culmination(): string {
    return "a Sightless Agony";
  }

  override get successEffects(): GrimHollowCurse["successEffects"] {
    return [{
      name: "Curse of Crushing Sensation: Painful Sensation",
      durationSeconds: 60,
      description: "You take 1d6 Thunder damage at the start of each of your turns.",
      midiChanges: [
        DDBEnricherData.ChangeHelper.overrideChange(`label=${this.data.name} (Start of Turn),turn=start,damageRoll=1d6,damageType=thunder,killAnim=true`, 20, "flags.midi-qol.OverTime"),
      ],
    }];
  }

  get stages(): GrimHollowCurse["stages"] {
    return [
      {
        name: "Curse of Crushing Sensation: Stage 1",
        description: "You avoid Bright Light, loud noises and extreme temperatures, and don't like to be touched.",
      },
      {
        name: "Curse of Crushing Sensation: Stage 2",
        description: "You can't wear armor and have Vulnerability to Thunder damage. You have Disadvantage on attack rolls if you or your target is in Bright Light.",
        changes: [DDBEnricherData.ChangeHelper.damageVulnerabilityChange("thunder")],
      },
      {
        name: "Curse of Crushing Sensation: Stage 3",
        description: "You are driven to find a dark and quiet lair and can't willingly leave it. Outside it you have Vulnerability to all damage except Psychic damage.",
      },
    ];
  }

}
