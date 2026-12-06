import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemFeature, itemProperty } from "./_ItemActivities";

/**
 * Royal Blade of Amphibios (The Griffon's Saddlebag: Book Two): a +2 rapier (DDB's). While holding it
 * you have a 30-foot swimming speed, walk on liquid surfaces as solid ground and hold your breath for
 * 30 minutes, and creatures with the Amphibious trait understand your words. 3 charges, all back at
 * dawn (DDB's): when you take the Attack action, a charge turns the blade into a silver tongue until
 * the end of your turn (Frog Tongue), adding 10 feet to its reach and dealing slashing damage
 * (Tongue Lash), and a hit forces a DC 16 Strength save or the target is pulled up to 10 feet
 * straight toward you (Tongue Pull). DDB's parsed save is replaced.
 */
export default class RoyalBladeOfAmphibios extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Frog Tongue", {
        activationType: "special",
        condition: "When you take the Attack action while holding the rapier: until the end of your turn its attacks are Tongue Lashes",
        charges: "1",
        duration: { value: "1", units: "turn" },
      }),
      itemActivity("Tongue Lash", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationCondition: "After the Frog Tongue this turn: the rapier's reach is 10 feet longer and it deals slashing damage. A hit forces the Tongue Pull save",
        data: {
          attack: { type: { value: "melee", classification: "weapon" } },
          // the rapier's own die and +2 as slashing; dnd5e adds the magic bonus to damage only on a base part
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "@mod + 2", types: ["slashing"] })] },
          range: { value: "15", units: "ft", special: "", override: true },
          duration: { value: "", units: "inst", special: "", override: true },
          visibility: { requireMagic: true },
        } as Partial<I5eActivity>,
        targetType: "creature",
        targetCount: "1",
      }, {
        generateAttack: true,
        generateDamage: true,
        generateRange: false,
      }),
      itemProperty("Tongue Pull", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], formula: "16" },
        activationType: "special",
        condition: "A Tongue Lash hits: on a failure the target is pulled up to 10 feet straight toward you",
        range: { value: null, units: "spec", special: "The creature hit" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Royal Blade of Amphibios: Amphibious Grace",
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.movement.speeds.swim")],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While holding the rapier: a swimming speed of 30 feet, you can stand on and move across liquid surfaces as if solid ground, hold your breath for up to 30 minutes, and creatures with the Amphibious trait understand your words.",
        },
      },
    ];
  }

}
