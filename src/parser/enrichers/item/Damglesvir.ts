import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature, itemProperty } from "./_ItemActivities";
import { instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Dämglesvir (Grim Hollow Campaign Guide), by tier of attunement. Aspirant: +2 (DDB's), every weapon
 * you wield deals an extra 1d6 Force damage, and the curse gives Disadvantage on Constitution saves
 * (one passive effect, in place of DDB's restricted attacks). Adept: a creature the sword damages
 * can't regain Hit Points until the start of your next turn (Unmending); a sweeping strike attacks
 * each chosen creature within reach, Proficiency Bonus times per Long Rest; the curse lowers your Hit
 * Point maximum by 1 on each hit until a Long Rest (Sword's Toll, dnd5e's maximum-reducing damage).
 * Master: once per Long Rest a hit on a creature with 100 Hit Points or fewer forces a DC 20
 * Constitution save or it dies (Slay); the curse stops you regaining Hit Points until the start of
 * your next turn after you hit, healing becoming Temporary Hit Points (Atrophy).
 */
export default class Damglesvir extends DDBEnricherData {

  static UNMENDING = "Unmending";

  static ATROPHY = "Atrophy";

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.data.type !== "weapon") return [];
    const instant: I5eActivityDuration = instantDuration();
    return [
      itemFeature(Damglesvir.UNMENDING, {
        condition: "Adept tier: a creature that takes damage from the sword can't regain Hit Points until the start of your next turn",
        targetCreature: true,
        rangeSpecial: "The creature damaged",
        duration: { value: "", units: "spec", special: "Until the start of your next turn" },
        effects: true,
      }),
      itemFeature("Sweeping Strike", {
        condition: "Adept tier: when you take the Attack action, replace one attack with the sword with an attack against each creature of your choice within reach",
        period: "lr",
        periodUses: "@prof",
      }),
      itemActivity("Sword's Toll", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "special",
        activationCondition: "Adept tier curse: when you hit a creature with the sword, your Hit Point maximum is reduced by 1 until you finish a Long Rest",
        data: {
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ customFormula: "1", types: ["maximum"] })] },
          duration: instant,
        },
      }),
      itemProperty("Slay", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "20" },
        condition: "Master tier: when you hit a creature that has 100 Hit Points or fewer, attempt to slay it: on a failed save it dies, on a success it takes normal damage",
        range: { value: null, units: "spec", special: "The creature hit" },
        uses: { max: "1", period: "lr" },
        noeffect: true,
        data: { duration: instant },
      }),
      itemFeature(Damglesvir.ATROPHY, {
        condition: "Master tier curse: after you hit with the sword",
        duration: { value: "", units: "spec", special: "Until the start of your next turn" },
        effects: true,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    // the Master property's daily use is the Slay activity's own
    return { uses: limitedUses({ max: "" }), retainActivityUseSpent: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (this.data.type !== "weapon") return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Aspirant",
        changes: [
          helper.unsignedAddChange("1d6[force]", 20, "system.rolls.damage.mwak.bonus"),
          helper.unsignedAddChange("1d6[force]", 20, "system.rolls.damage.rwak.bonus"),
          helper.disadvantageAbilitySaveChange("con"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Aspirant tier: any weapon you wield deals an extra 1d6 Force damage; curse: Disadvantage on Constitution saving throws.",
        },
      },
      {
        name: "Dämglesvir: Unmending",
        activityMatch: Damglesvir.UNMENDING,
        changes: [helper.damageImmunityChange("healing")],
        options: { transfer: false, expiry: "sourceStart", description: "Can't regain Hit Points until the start of the wielder's next turn." },
      },
      {
        name: "Dämglesvir: Atrophy",
        activityMatch: Damglesvir.ATROPHY,
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "You can't regain Hit Points until the start of your next turn; any effect that would restore Hit Points grants that many Temporary Hit Points instead.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    const activities = this.data.system.activities as Record<string, I5eActivity> | undefined;
    for (const [id, activity] of Object.entries(activities ?? {})) {
      if (activity.type === "attack" && (activity.name ?? "").startsWith("Restriction:")) delete activities![id];
    }
  }

}
