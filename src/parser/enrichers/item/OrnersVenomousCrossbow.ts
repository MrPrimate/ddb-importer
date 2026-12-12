import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemProperty, weaponRange } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";
import { activityDuration, activityRange, activityTemplate, attackPatch, damagePatch, instantDuration, selfRange, specialDuration } from "../data/ActivityShapes";

/**
 * Orner's Venomous Crossbow (The Griffon's Saddlebag: Book Two): a +1 hand crossbow (DDB's) with 4
 * charges, 1d3 + 1 back at dawn (DDB's). A charge spent when you attack coats the bolt (Venomous
 * Shot, an attack spending it hit or miss): on a hit the target takes an extra 1d6 poison and makes a
 * DC 13 Constitution save or is poisoned until the end of its next turn (Venomous Bolt). Spending the
 * last charge calls for a d20: on a 1 the vessels burst in a 20-foot sphere centred on you, 1d12
 * poison and a DC 15 Constitution save or poisoned for 1 minute (Vessels Burst), and the crossbow
 * stops being magical. DDB's restricted attack and its two saves are replaced.
 */
export default class OrnersVenomousCrossbow extends WeaponProperties {

  static SHOT = "Venomous Shot";

  static BOLT = "Venomous Bolt";

  static BURST = "Vessels Burst";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      // the charge is spent as the attack is made, hit or miss
      itemActivity(OrnersVenomousCrossbow.SHOT, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationCondition: "An attack with the crossbow, spending a charge to coat the bolt in venom: on a hit the target also makes the Venomous Bolt save",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        // attacks are exempt from the default attunement gate; the charges are the attuned wielder's
        requireMagic: true,
        data: {
          attack: attackPatch({ type: "ranged", classification: "weapon" }),
          damage: damagePatch({ includeBase: true, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["poison"] })] }),
          duration: instantDuration(),
          // not overridden: dnd5e takes the crossbow's own range
          range: activityRange({ units: "", override: false }),
        } as Partial<I5eActivity>,
        targetType: "creature",
        targetCount: "1",
      }, {
        generateAttack: true,
        generateDamage: true,
        includeBaseDamage: true,
        generateRange: false,
      }),
      itemProperty(OrnersVenomousCrossbow.BOLT, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: "13" },
        condition: "A Venomous Shot hits",
        range: weaponRange(this),
        noeffect: false,
        data: { duration: specialDuration("Until the end of its next turn") },
      }),
      lastChargeCheck("After spending the crossbow's last charge: on a 1 the vessels shatter (Vessels Burst) and the crossbow ceases to be magical and loses its properties"),
      itemProperty(OrnersVenomousCrossbow.BURST, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, types: ["poison"] })],
        onSave: "full",
        condition: "The last charge check rolls a 1: poison sprays from the shattered vessels",
        template: activityTemplate({ type: "sphere", size: "20" }),
        range: selfRange(),
        noeffect: false,
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Orner's Venomous Crossbow: Venom",
        activityMatch: OrnersVenomousCrossbow.BOLT,
        statuses: ["Poisoned"],
        options: { transfer: false, expiry: "targetEnd", description: "Poisoned until the end of your next turn." },
      },
      {
        name: "Orner's Venomous Crossbow: Burst Vessels",
        activityMatch: OrnersVenomousCrossbow.BURST,
        statuses: ["Poisoned"],
        options: { transfer: false, durationSeconds: 60, description: "Poisoned for 1 minute by the crossbow's shattered vessels." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        // DDB's venom as a restricted attack, and the two saves parsed from the text
        for (const [id, activity] of Object.entries(activities)) {
          if (activity.name?.startsWith("Restriction: ") || ["Con Save", "Save"].includes(activity.name ?? "")) delete activities[id];
        }
      },
    };
  }

}
