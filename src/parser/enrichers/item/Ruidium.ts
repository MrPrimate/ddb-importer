import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Ruidium weapons, armor and shield (Critical Role: Call of the Netherdeep), every record through the
 * name hint. DDB's modifiers give the psychic resistance (armor, shield), the swimming speed and the
 * weapons' extra 2d6 psychic; breathing water is text. Ruidium Corruption is a DC 20 (DC 15 for armor)
 * Charisma save on yourself: on a weapon after an attack roll of 1, on armor after a saving throw of 1,
 * on the shield after Psychic Reflection; a failure applies an exhaustion level (as the Blood Amulet)
 * and corrupts you (by hand). The shield's Psychic Reflection turns the psychic damage you would take
 * on a creature within 30 feet (0 plus that damage as the situational bonus). The parse made the
 * corruption a save with no trigger, with no activation on armor, or a reaction at 30 feet. The
 * carried benefits are transfer effects, so dnd5e suppresses them while the item is unequipped.
 */
export default class Ruidium extends DDBEnricherData {

  static WEAPON_ROOT_ID = 4698537;

  /** Null for anything else the "Ruidium " hint reaches (a homebrew ruidium trinket), left as parsed. */
  get kind(): "weapon" | "armor" | "shield" | null {
    // by the equipment type, which a character's nickname for the item does not change
    const equipmentType = (this.data.system as { type?: { value?: string } } | undefined)?.type?.value ?? "";
    if (equipmentType === "shield") return "shield";
    // DDB's family root (typed ammunition), by its definition id: a nickname cannot reach it
    if (this.data.type === "weapon" || this.ddbParser?.ddbDefinition?.id === Ruidium.WEAPON_ROOT_ID) return "weapon";
    return ["light", "medium", "heavy"].includes(equipmentType) ? "armor" : null;
  }

  get corruption(): { dc: string; trigger: string } {
    switch (this.kind) {
      case "armor": return { dc: "15", trigger: "When you roll a 1 on a saving throw while wearing this armor" };
      case "shield": return { dc: "20", trigger: "When you use Psychic Reflection" };
      default: return { dc: "20", trigger: "When you roll a 1 on an attack roll with this weapon" };
    }
  }

  get corruptionData(): IDDBActivityData {
    const { dc, trigger } = this.corruption;
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      name: "Ruidium Corruption",
      activationType: "special",
      activationCondition: `${trigger}: on a failure gain an exhaustion level (set it by hand where the effect does not raise it), and become corrupted if you are not already`,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
        save: { ability: ["cha"], dc: { calculation: "", formula: dc } },
        damage: { onSave: "none", parts: [] },
      },
    };
  }

  /** A weapon keeps its attack; the root weapon record's and the armor's parsed save becomes the corruption save. */
  override get type(): IDDBActivityType | null {
    if (!this.kind) return null;
    if (this.kind === "shield") return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
    if (this.kind === "armor" || this.data.type !== "weapon") return DDBEnricherData.ACTIVITY_TYPES.SAVE;
    return null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.kind) return null;
    if (this.kind === "shield") {
      return {
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        name: "Psychic Reflection",
        activationType: "reaction",
        activationCondition: "When you take psychic damage while holding the shield: another creature you can see takes it instead (enter the psychic damage you would have taken, after resistance, as the situational bonus, and leave it out of your own damage)",
        noConsumeTargets: true,
        targetType: "creature",
        targetCount: 1,
        noTemplate: true,
        data: {
          range: { value: "30", units: "ft", special: "", override: true },
          duration: { value: "", units: "inst", special: "", override: true },
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["psychic"] })] },
        },
      };
    }
    if (this.kind === "armor" || this.data.type !== "weapon") return this.corruptionData;
    return null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.kind || this.kind === "armor" || (this.kind === "weapon" && this.data.type !== "weapon")) return [];
    const { dc, trigger } = this.corruption;
    return [
      itemProperty("Ruidium Corruption", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], formula: dc },
        condition: `${trigger}: on a failure gain an exhaustion level (set it by hand where the effect does not raise it), and become corrupted if you are not already`,
        selfTarget: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.kind) return [];
    return [{
      name: "Ruidium Corruption",
      activityMatch: "Ruidium Corruption",
      statuses: ["Exhaustion"],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "You gain 1 exhaustion level, and you become corrupted by ruidium if you are not already.",
      },
    }];
  }

}
