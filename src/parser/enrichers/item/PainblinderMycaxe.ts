import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";
import { activityDuration, specialDuration } from "../data/ActivityShapes";

/**
 * Painblinder Mycaxe (Heliana's Guide to Monster Hunting: Part 2), every weapon record. Painblind
 * Spores (a bonus action, once per long rest, Rare once per short or long rest) gives +2 (Rare +3)
 * to melee damage rolls with this axe and Resistance to bludgeoning, piercing and slashing damage
 * until the start of your next turn, kept going by Inhale Again (a bonus action, no use) each turn
 * for up to 1 minute; Rare adds Advantage on Strength and Constitution checks and saving throws.
 * Spores Wear Off poisons you for ten minutes per round of the spores (set by hand). DDB's
 * unsuffixed record reads as Uncommon.
 */
export default class PainblinderMycaxe extends WeaponProperties {

  static SPORES = "Painblind Spores";

  static SUSTAIN = "Inhale Again";

  static CRASH = "Spores Wear Off";

  get rare(): boolean {
    return rarityAtLeast(this.recordName, "rare", "uncommon");
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(PainblinderMycaxe.SPORES, {
        activationType: "bonus",
        condition: "While holding the axe. The effects last until the start of your next turn; Inhale Again at the start of that turn keeps them going, for up to 1 minute",
        period: this.rare ? "sr" : "lr",
        duration: activityDuration({ units: "round", value: "1", special: "Until the start of your next turn" }),
        effects: true,
      }),
      itemFeature(PainblinderMycaxe.SUSTAIN, {
        activationType: "bonus",
        condition: "Only at the start of a turn right after one you used Painblind Spores or Inhale Again, up to 1 minute from the first inhalation: the effects last until the start of your next turn",
        duration: activityDuration({ units: "round", value: "1", special: "Until the start of your next turn" }),
        effects: true,
      }),
      itemFeature(PainblinderMycaxe.CRASH, {
        condition: "When Painblind Spores ends: you are poisoned for ten minutes for each round you were under the spores' influence",
        duration: specialDuration("Ten minutes per round of Painblind Spores"),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const bonus = rarityValue(this.recordName, { uncommon: "2", rare: "3" });
    const advantage = this.rare
      ? ["str", "con"].flatMap((ability) => [helper.advantageAbilityCheckChange(ability), helper.advantageAbilitySaveChange(ability)])
      : [];
    return [
      {
        name: `${PainblinderMycaxe.SPORES}`,
        activitiesMatch: [PainblinderMycaxe.SPORES, PainblinderMycaxe.SUSTAIN],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "turnStart",
          description: `+${bonus} to damage rolls of melee weapon attacks with the mycaxe and Resistance to bludgeoning, piercing and slashing damage${this.rare ? ", with Advantage on Strength and Constitution checks and saving throws" : ""}. Ends at the start of your next turn unless you inhale the spores again.`,
        },
        changes: [
          helper.ruleBonusChange("damage", bonus, { conditions: [...helper.MELEE_WEAPON_ATTACK_FILTER, this.selfIdentifierFilter] }),
          ...["bludgeoning", "piercing", "slashing"].map((type) => helper.damageResistanceChange(type)),
          ...advantage,
        ],
      },
      {
        name: "Poisoned",
        activityMatch: PainblinderMycaxe.CRASH,
        statuses: ["Poisoned"],
        options: { transfer: false, durationSeconds: null, expiry: null },
      },
    ];
  }

}
