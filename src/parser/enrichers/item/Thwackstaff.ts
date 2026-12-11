import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, offMidiHitPath, weaponStrike } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Thwackstaff (The Griffon's Saddlebag: Book One): a finesse quarterstaff. Its +1 to Charisma
 * (Performance) applies only to a performance using the staff, so DDB's bonus is a disabled toggle.
 * 3 charges, all back at dawn (DDB's): when a creature you can see hits you with a melee attack, a
 * Reaction and a charge roll 1d6 added to your AC against it (Punishing Parry). If that turns the hit into
 * a miss, you attack the creature as part of the Reaction, adding the d6 rolled to the damage (Riposte).
 */
export default class Thwackstaff extends WeaponProperties {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const riposte = weaponStrike("Riposte", {
      parts: [],
      condition: "Punishing Parry turned the hit into a miss: attack the creature as part of the same Reaction. Add the d6 rolled to the damage as a situational bonus",
    });
    foundry.utils.setProperty(riposte, "build.activationOverride.type", "special");
    foundry.utils.setProperty(riposte, "build.activationOverride.value", null);
    return [
      offMidiHitPath(itemFeature("Punishing Parry", {
        activationType: "reaction",
        charges: "1",
        condition: "A creature you can see hits you with a melee attack: add the roll to your AC against that attack, potentially turning the hit into a miss",
        roll: activityRoll({ formula: "1d6", name: "AC Bonus" }),
      })),
      riposte,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Thwackstaff: Performer",
      changes: [DDBEnricherData.ChangeHelper.addChange("1", 20, "system.skills.prf.roll.bonus")],
      options: {
        transfer: true,
        disabled: true,
        description: "+1 bonus to Charisma (Performance) checks to put on an entertaining performance using the staff. Enable this effect for such a check.",
      },
    }];
  }

}
