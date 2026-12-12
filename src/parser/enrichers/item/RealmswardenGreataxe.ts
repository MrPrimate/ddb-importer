import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemCast, itemFeature, setItemCastDetails, setItemCastManualUse } from "./_ItemActivities";
import { activityActivation, attackPatch, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Realmswarden Greataxe (The Griffon's Saddlebag: Book Two): a +3 greataxe dealing force damage instead
 * of slashing (DDB's). A bonus action raises or dismisses its blade of prismatic light (bright 15
 * feet, dim 15 more; resizing it by 5 feet is by hand). A hit on an aberration or undead
 * deals an extra 1d12 radiant (Realmswarden Strike, beside the axe's own attack). Over 1 minute you
 * can trace a symbol (DC 17) on the axe, triggered only by a creature you hit with it, which alone it
 * affects; aberrations and undead save at Disadvantage. Once used, not again for 12 hours: one use of
 * the cast's own, restored by hand.
 */
export default class RealmswardenGreataxe extends WeaponProperties {

  static BLADE = "Prismatic Blade";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Realmswarden Strike", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationCondition: "An attack with the axe against an aberration or Undead",
        // the axe's magic: the plain attack stays usable unattuned
        requireMagic: true,
        data: {
          attack: attackPatch({ type: "melee", classification: "weapon" }),
          damage: damagePatch({ includeBase: true, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, types: ["radiant"] })] }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
        targetType: "creature",
        targetCount: "1",
      }, {
        generateAttack: true,
        generateDamage: true,
        includeBaseDamage: true,
        generateRange: false,
      }),
      itemFeature(RealmswardenGreataxe.BLADE, {
        activationType: "bonus",
        condition: "While grasping the hilt: the blade of prismatic light appears (or disappears: delete the effect). While it persists, a bonus action expands or reduces its bright and dim light by 5 feet each (10 to 30 feet each, by hand)",
        effects: true,
      }),
      itemCast("Symbol", { dc: 17 }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Realmswarden Greataxe: Prismatic Blade",
        activityMatch: RealmswardenGreataxe.BLADE,
        tokenChanges: [
          helper.upgradeChange(15, 20, "token.light.bright"),
          helper.upgradeChange(30, 20, "token.light.dim"),
        ],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "The blade sheds bright light in a 15-foot radius and dim light for an additional 15 feet." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Symbol: {
        activation: activityActivation({
          type: "minute",
          value: 1,
          condition: "Trace the glyph on the axe: it moves with the axe and triggers only when you hit a creature with it, affecting only that creature, and ends once it has saved. Aberrations and Undead have Disadvantage on the save. One glyph at a time",
        }),
        range: { value: "", units: "touch" },
      },
    });
    // not again until 12 hours have passed, a period dnd5e lacks
    setItemCastManualUse(this.data, ["Symbol"]);
  }

}
