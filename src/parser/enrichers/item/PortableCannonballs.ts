import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";

/**
 * Portable Cannonballs (Valda's Spire of Secrets: Player Pack): twenty iron balls. Poured out as a
 * Utilize action they are ball bearings (DC 10 Dexterity or Prone); a Bonus Action expands any number
 * into cannonballs, which knock down creatures in their path rolling downhill (DC 13 Dexterity, 2d10
 * Bludgeoning and Prone if Large or smaller); a ball fired as ammunition can be expanded in midair as a
 * Bonus Action, its hit dealing 2d12 Bludgeoning.
 */
export default class PortableCannonballs extends DDBEnricherData {

  static ROLL = "Rolling Cannonballs";
  static BEARINGS = "Pour Out as Ball Bearings";
  static SLIP = "Slip on the Bearings";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: PortableCannonballs.ROLL,
      activationType: "special",
      activationCondition: "A creature in the path of one or more expanded cannonballs rolling downhill; a failure knocks it Prone if it is Large or smaller",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        save: { ability: ["dex"], dc: { calculation: "", formula: "13" } },
        damage: {
          onSave: "none",
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["bludgeoning"] })],
        },
        range: { value: null, units: "spec", special: "The path of the rolling cannonballs", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        target: { override: true, affects: { type: "creature", count: "", choice: false, special: "Each creature in the cannonballs' path" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      // as Ball Bearings: pouring places the square, whose region rolls the save for each creature entering it
      itemProperty(PortableCannonballs.BEARINGS, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "action",
        condition: "Pour the balls out of their bag (a Utilize action) to cover a level 10-foot-square area within 10 feet of you: a creature moving across it makes the Slip save",
        template: { type: "square", size: "10" },
        range: { value: "10", units: "ft" },
        data: {
          duration: { value: "", units: "inst", special: "", override: true },
          behaviors: [
            DDBEnricherData.BehaviorHelper.activity({
              events: ["tokenEnter"],
              enterOn: "movement",
              activityName: PortableCannonballs.SLIP,
            }),
          ],
        },
      }),
      itemProperty(PortableCannonballs.SLIP, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "special",
        condition: "A creature moving across the poured ball bearings; a failure knocks it Prone",
        save: { ability: ["dex"], formula: "10" },
        range: { value: null, units: "self" },
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemFeature("Expand into Cannonballs", {
        activationType: "bonus",
        condition: "Speak the command word: any number of the balls you choose expand into 10-pound cannonballs, suitable for firing from a cannon",
      }),
      itemProperty("Expand in Midair", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "bonus",
        condition: "When you make an attack with an iron ball as ammunition (a Sling Bullet or Firearm Bullet), expand it in midair: on a hit the attack deals this Bludgeoning damage instead of its own, with the attack's ability modifier (Dexterity, as slings and firearms use; change it in the roll if the attack used another ability)",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 12, bonus: "@abilities.dex.mod", types: ["bludgeoning"] })],
        range: { value: null, units: "spec", special: "The creature the ball hits" },
        noeffect: true,
        // it replaces the hit's damage, so it rolls as a critical when the attack crits
        data: { damage: { critical: { allow: true } }, duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Portable Cannonballs: Knocked Down",
        activityMatch: PortableCannonballs.ROLL,
        statuses: ["Prone"],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Knocked Prone by a rolling cannonball (Large or smaller creatures only)." },
      },
      {
        name: "Portable Cannonballs: Slipped",
        activityMatch: PortableCannonballs.SLIP,
        statuses: ["Prone"],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Slipped on the ball bearings." },
      },
    ];
  }

}
