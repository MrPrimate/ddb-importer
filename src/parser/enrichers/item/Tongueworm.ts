import DDBEnricherData from "../data/DDBEnricherData";
import { ACTOR_PROF_ATTACK_BONUS, itemProperty } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Tongueworm (Exploring Eberron), a daelkyr symbiont. Worm Strike, a Bonus Action, is an Unarmed
 * Strike with the worm, Strength or Dexterity for the attack (Dexterity set, with your proficiency
 * bonus), dealing 1d4 + that modifier piercing instead of the strike's normal damage; Worm Venom is
 * the hit's DC 13 Constitution save against being Poisoned until the start of your next turn. DDB's
 * parse rolled two piercing dice on the save.
 */
export default class Tongueworm extends DDBEnricherData {

  // the condition is applied by the enricher's own effect
  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  static STRIKE = "Worm Strike";

  static VENOM = "Worm Venom";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(Tongueworm.STRIKE, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "@mod", types: ["piercing"] })],
        activationType: "bonus",
        condition: "An Unarmed Strike with the worm, using Strength or Dexterity (set the attack's ability to Strength if you prefer it). On a hit, the target makes the Worm Venom save",
        range: { value: "5", units: "ft" },
        noeffect: true,
        data: {
          attack: { ability: "dex", bonus: ACTOR_PROF_ATTACK_BONUS, type: { value: "melee", classification: "unarmed" } },
          visibility: { requireMagic: true },
        } as Partial<I5eActivity>,
      }),
      itemProperty(Tongueworm.VENOM, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "13" },
        condition: "Worm Strike hits: the target is Poisoned on a failure",
        range: { value: "5", units: "ft" },
        data: { duration: activityDuration({ units: "round", value: "1", special: "Until the start of your next turn" }) },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Tongueworm: Poisoned",
      activityMatch: Tongueworm.VENOM,
      statuses: ["Poisoned"],
      options: { transfer: false, durationSeconds: null, expiry: "sourceStart" },
    }];
  }

}
