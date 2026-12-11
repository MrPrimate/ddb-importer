import DDBEnricherData from "../data/DDBEnricherData";
import { ACTOR_PROF_ATTACK_BONUS, itemProperty } from "./_ItemActivities";
import { attackPatch, feetRange } from "../data/ActivityShapes";

/**
 * Throwing Scarab (Exploring Eberron), a daelkyr symbiont: each attack of your Attack action can use
 * a chitin shard, a magical simple melee weapon you are proficient with (Finesse, Light, Thrown 20/60
 * feet), dealing 1d4 piercing plus 1d4 acid, with your modifier on the piercing die. Shard and
 * Thrown Shard (the ranged throw) add your proficiency bonus and use Dexterity, a finesse weapon's
 * usual choice. DDB's parse rolled both dice as a damage activity.
 */
export default class ThrowingScarab extends DDBEnricherData {

  static shard(name: string, ranged: boolean): IDDBAdditionalActivity {
    return itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "@mod", types: ["piercing"] }),
        DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["acid"] }),
      ],
      activationType: "action",
      condition: `One attack of your Attack action: extrude a chitin shard into your empty hand. It dissolves as soon as it hits or misses. Finesse: set the attack's ability to Strength if it is higher${ranged ? ". Disadvantage on the attack beyond 20 feet" : ""}`,
      // the long range, so a range check does not refuse a throw past 20 feet
      range: ranged ? feetRange("60") : feetRange("5"),
      noeffect: true,
      requireMagic: true,
      data: {
        // a trinket's attack has no weapon proficiency of its own, and dnd5e picks Strength for a melee
        // attack and Dexterity for a ranged one; the shard is a finesse weapon, so Dexterity
        attack: attackPatch({
          ability: "dex",
          bonus: ACTOR_PROF_ATTACK_BONUS,
          type: ranged ? "ranged" : "melee",
          classification: "weapon",
        }),
      } as Partial<I5eActivity>,
    });
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [ThrowingScarab.shard("Shard", false), ThrowingScarab.shard("Thrown Shard", true)];
  }

}
