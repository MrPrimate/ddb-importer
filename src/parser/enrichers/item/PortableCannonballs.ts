import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activitySave, activityTemplate, damagePatch, feetRange, instantDuration, selfRange, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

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
        save: activitySave({ ability: ["dex"], dc: "13" }),
        damage: damagePatch({
          onSave: "none",
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["bludgeoning"] })],
        }),
        range: specialRange("The path of the rolling cannonballs"),
        duration: instantDuration(),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature in the cannonballs' path",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      // as Ball Bearings: pouring places the square, whose region rolls the save for each creature entering it
      itemProperty(PortableCannonballs.BEARINGS, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "action",
        condition: "Pour the balls out of their bag (a Utilize action) to cover a level 10-foot-square area within 10 feet of you: a creature moving across it makes the Slip save",
        template: activityTemplate({ type: "square", size: "10" }),
        range: feetRange("10"),
        data: {
          duration: instantDuration(),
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
        save: { ability: ["dex"], dc: "10" },
        range: selfRange(),
        data: { duration: instantDuration() },
      }),
      itemFeature("Expand into Cannonballs", {
        activationType: "bonus",
        condition: "Speak the command word: any number of the balls you choose expand into 10-pound cannonballs, suitable for firing from a cannon",
      }),
      itemProperty("Expand in Midair", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "bonus",
        condition: "When you make an attack with an iron ball as ammunition (a Sling Bullet or Firearm Bullet), expand it in midair: on a hit the attack deals this Bludgeoning damage instead of its own, with the attack's ability modifier (Dexterity, as slings and firearms use; change it in the roll if the attack used another ability)",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 12, bonus: "@abilities.dex.mod", types: ["bludgeoning"] })],
        range: specialRange("The creature the ball hits"),
        noeffect: true,
        // it replaces the hit's damage, so it rolls as a critical when the attack crits
        data: { damage: damagePatch({ critical: true }), duration: instantDuration() },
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
