import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemHeal, itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Violet King's Promise (The Griffon's Saddlebag: Book Two), a rapier and spellcasting focus: an extra
 * 1d8 fire on a hit and 7 charges regained at dawn (DDB's). A reaction imposes Disadvantage on a spell
 * attack against you or a target within 5 feet of you (Royal Protection); a miss by a spell of 1st
 * level or higher gives back a charge (Regain Charge). Its decrees:
 * - Clemency (reaction, 2 charges): after you heal a single creature with a spell of 1st level or
 *   higher, a creature within 10 feet of it regains 1d8 per spell level (scaled to it), and each has
 *   Advantage on its next ability check or saving throw before the end of its next turn (AC5e).
 * - Condemn (reaction, 2 charges): after a spell damages a single creature, it and a creature within
 *   10 feet of it make a Dexterity save against your spell save DC: 3d8 fire and Disadvantage on the
 *   next attack roll before the end of its next turn (AC5e), or half and no Disadvantage.
 * - Overrule (no action, 1 or 2 charges): each charge maximises two dice of a healing or spell attack
 *   roll, or an attack with the rapier (by hand).
 *
 * The flaw after 24 hours of attunement (DDB's effect: Disadvantage on Intimidation and -5 to
 * initiative) is disabled, to enable once it takes hold.
 */
export default class VioletKingsPromise extends DDBEnricherData {

  static CLEMENCY = "Decree: Clemency";

  static CONDEMN = "Decree: Condemn";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant: Partial<I5eActivity> = { duration: instantDuration() };
    const clemency = itemHeal(
      VioletKingsPromise.CLEMENCY,
      DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["healing"], scalingMode: "whole" }),
      {
        activationType: "reaction",
        condition: "When you cast a spell of 1st level or higher that restores hit points to a single creature: a different creature within 10 feet of it regains 1d8 hit points per spell level (scale to it); apply the effect to both",
        selfTarget: false,
        targetCount: "1",
        range: { value: null, units: "spec", special: "Within 10 feet of the spell's target" },
        charges: "2",
        noeffect: false,
        // midi would otherwise offer the decree after a rapier attack
        data: { ...instant, midiProperties: { otherActivityCompatible: false } } as Partial<I5eActivity>,
      },
    );
    // one die per level of the healing spell, at no extra charge: the charge target does not scale
    foundry.utils.setProperty(clemency, "overrides.addConsumptionScalingMax", "9");

    const overrule = itemFeature("Decree: Overrule", {
      condition: "After you roll dice to restore hit points to a single creature, or damage for a spell attack or an attack with the rapier: each charge spent (up to 2) uses the highest number possible for two of those dice",
      charges: "1",
    });
    foundry.utils.mergeObject(overrule.overrides ?? {}, { addScalingMode: "amount", addScalingFormula: "1", addConsumptionScalingMax: "2" });

    return [
      itemFeature("Royal Protection", {
        activationType: "reaction",
        condition: "An attacker makes a spell attack against you or a target within 5 feet of you while you hold the rapier: impose Disadvantage on the attack roll. If it misses and was a spell of 1st level or higher, use Regain Charge",
        range: { value: "5", units: "ft" },
        targetCreature: true,
      }),
      itemFeature("Regain Charge", {
        condition: "A spell attack of 1st level or higher you imposed Disadvantage on misses",
        charges: "-1",
      }),
      clemency,
      itemProperty(VioletKingsPromise.CONDEMN, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], calculation: "spellcasting" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, types: ["fire"] })],
        onSave: "half",
        activationType: "reaction",
        condition: "When you cast a spell that deals damage to a single creature: that target and a different creature within 10 feet of it",
        targetCount: "2",
        range: { value: null, units: "spec", special: "The spell's target and a creature within 10 feet of it" },
        charges: "2",
        data: { ...instant, damage: { critical: { allow: false } }, midiProperties: { otherActivityCompatible: false } } as Partial<I5eActivity>,
      }),
      overrule,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Decree: Clemency",
        activityMatch: VioletKingsPromise.CLEMENCY,
        options: {
          transfer: false,
          durationSeconds: 12,
          expiry: "targetEnd",
          description: "Advantage on the next ability check or saving throw made before the end of its next turn.",
        },
        ac5eChanges: [
          helper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.check.advantage"),
          helper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
      },
      {
        name: "Decree: Condemned",
        activityMatch: VioletKingsPromise.CONDEMN,
        options: {
          transfer: false,
          durationSeconds: 12,
          expiry: "targetEnd",
          description: "Disadvantage on the next attack roll made before the end of its next turn.",
        },
        ac5eChanges: [helper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.disadvantage")],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        // the parser reads the Condemn decree's damage as a second rapier attack
        for (const [id, activity] of Object.entries(activities)) {
          if (activity.type === "attack" && activity.name?.startsWith("Restriction")) delete activities[id];
        }
        // DDB's effect for the flaw is named for the item; the decrees' own effects are left alone
        for (const effect of (enricher.data.effects ?? []) as I5eEffectData[]) {
          if (!effect.transfer || effect.name !== enricher.data.name) continue;
          effect.disabled = true;
          foundry.utils.setProperty(effect, "description", "The flaw after you are attuned for 24 consecutive hours: Disadvantage on Charisma (Intimidation) checks and a -5 penalty to initiative rolls. Enable this effect once it takes hold; a greater restoration spell removes it, but not while you are attuned.");
        }
      },
    };
  }

}
