import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, offMidiHitPath, weaponStrike } from "./_ItemActivities";
import { activityDuration, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Dragon-Kindled Edge (The Griffon's Saddlebag: Book One): a +3 longsword (DDB's bonus); you know
 * Draconic while attuned (DDB's). Hits on a Dragon deal an extra 2d6 (Dragonslayer Strike). Kindled
 * Cleave, once per dawn (DDB's use): a reaction to a hostile dragon's breath weapon shields you and a
 * 30-foot cone behind you, and a damaging breath wreathes the sword in its element for 1 minute
 * (bright 10 feet, dim 10 more). The first hit in that time deals an extra 6d6 of the breath's type
 * that ignores Resistance and Immunity (Haze Strike, a damage roll of the 6d6 alone, so the damage
 * application rule ignoring them reaches no other damage). Lesser Draconic Resistance: once per
 * dawn, turn a save failed by 4 or less into a success. The strikes, hidden until attuned, replace
 * DDB's restricted attacks.
 */
export default class DragonKindledEdge extends WeaponProperties {

  static CLEAVE = "Kindled Cleave";

  // DDB's list of breath weapon damage types
  static BREATH_TYPES = ["acid", "cold", "fire", "lightning", "poison", "force", "necrotic", "psychic", "radiant", "thunder"];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Dragonslayer Strike", {
        parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "slashing" })],
        condition: "Against a Dragon",
        requireMagic: true,
      }),
      offMidiHitPath(itemFeature(DragonKindledEdge.CLEAVE, {
        activationType: "reaction",
        charges: "1",
        condition: "You are affected by a Hostile dragon's breath weapon: hold the blade before you. You and any creature in a 30-foot Cone behind you are unaffected by it. A damaging breath leaves the sword in an elemental haze for 1 minute",
        duration: activityDuration({ units: "minute", value: "1" }),
        effects: true,
      })),
      offMidiHitPath(itemProperty("Haze Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, types: DragonKindledEdge.BREATH_TYPES })],
        condition: "The first target you hit with an attack roll while the sword has the haze: the breath weapon's damage type, ignoring Resistance and Immunity",
        range: specialRange("The target you hit"),
        noeffect: true,
        data: { duration: instantDuration() },
      })),
      offMidiHitPath(itemFeature("Lesser Draconic Resistance", {
        period: "dawn",
        condition: "You fail a saving throw by 4 or less: you succeed instead",
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [
      // dnd5e 6.1 damage application rules scoped to the haze's strike
      ...DDBEnricherData.ignoreDamageReductionEffect("Dragon-Kindled Edge: Ignore Damage Reduction", "ALL", {
        immunity: true,
        conditions: [this.selfIdentifierFilter, { k: "activity.name", o: "icontains", v: "Haze" }],
      }),
      {
        name: "Dragon-Kindled Edge: Elemental Haze",
        activityMatch: DragonKindledEdge.CLEAVE,
        tokenChanges: [
          helper.upgradeChange(10, 20, "token.light.bright"),
          helper.upgradeChange(20, 20, "token.light.dim"),
        ],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "The sword's elemental haze sheds bright light in a 10-foot radius and dim light for an additional 10 feet. The first target you hit with it in that time takes an extra 6d6 damage of the breath weapon's type, ignoring Resistance and Immunity (Haze Strike).",
        },
      },
    ];
  }

}
