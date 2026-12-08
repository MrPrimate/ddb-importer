import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastCharges, setItemCastDetails, setItemCastUses } from "./_ItemActivities";

/**
 * Indorius's Crown (Grim Hollow Campaign Guide), by tier of attunement. Aspirant: Advantage on
 * Charisma checks and saves; 12 charges (2d4 + 4 at dawn, DDB's) casting Compulsion (4), Dominate
 * Person (5), Hellish Rebuke (1), Hold Person (2) or Suggestion (2) at DC 18; the curse gives
 * Disadvantage on Wisdom (Insight) checks and Wisdom saves. Adept: a Bonus Action commands a Friendly
 * creature to use its Reaction to attack or cast (Proficiency Bonus times per Long Rest); Friendly
 * creatures within 10 feet add 1d4 to attack rolls and saves (an applied effect for them); the curse
 * frightens an ally within 10 feet who misses or fails a check until the end of its next turn.
 * Master: replace a Charisma check's roll with 14; Dominate Monster or Power Word Stun at DC 18 once
 * per Long Rest between them (each cast has a use, spend the other by hand); the curse gives
 * Disadvantage on attacks and no concentration with no Friendly creature within 10 feet (a
 * disabled effect to enable then).
 */
export default class IndoriussCrown extends DDBEnricherData {

  static PRESENCE = "Commanding Presence";

  static STARE = "Judgmental Stare";

  static ASPIRANT_SPELLS = ["Compulsion", "Dominate Person", "Hellish Rebuke", "Hold Person", "Suggestion"];

  static MASTER_SPELLS = ["Dominate Monster", "Power Word Stun"];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Royal Command", {
        activationType: "bonus",
        condition: "Adept tier: a Friendly creature who can see or hear you must use its Reaction to make a weapon attack or Unarmed Strike, or to cast a cantrip or spell of level 2 or lower with a casting time of an action",
        period: "lr",
        periodUses: "@prof",
        targetCreature: true,
        rangeSpecial: "A Friendly creature who can see or hear you",
      }),
      itemFeature(IndoriussCrown.PRESENCE, {
        condition: "Adept tier: Friendly creatures within 10 feet who can see or hear you, while you are not Unconscious",
        targetCreature: true,
        targetCount: "",
        rangeSpecial: "Friendly creatures within 10 feet",
        duration: { value: "", units: "spec", special: "While within 10 feet of you" },
        effects: true,
      }),
      itemFeature(IndoriussCrown.STARE, {
        condition: "Adept tier curse: an ally within 10 feet of you misses with an attack roll or fails an ability check, even if it has Immunity to the Frightened condition",
        targetCreature: true,
        rangeSpecial: "The ally",
        duration: { value: "", units: "spec", special: "Until the end of its next turn" },
        effects: true,
      }),
      itemFeature("Imperial Certainty", {
        condition: "Master tier: after you make a Charisma check, replace the number you roll with a 14",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Aspirant",
        changes: [
          helper.advantageAbilityCheckChange("cha"),
          helper.advantageAbilitySaveChange("cha"),
          helper.disadvantageSkillChange("ins"),
          helper.disadvantageAbilitySaveChange("wis"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Aspirant tier: Advantage on Charisma ability checks and saving throws; curse: Disadvantage on Wisdom (Insight) checks and Wisdom saving throws.",
        },
      },
      {
        name: `Indorius's Crown: ${IndoriussCrown.PRESENCE}`,
        activityMatch: IndoriussCrown.PRESENCE,
        changes: [
          ...["mwak", "rwak", "msak", "rsak"].map((type) => helper.unsignedAddChange("1d4", 20, `system.rolls.attack.${type}.bonus`)),
          helper.unsignedAddChange("1d4", 20, "system.rolls.ability.save.bonus"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Add 1d4 to attack rolls and saving throws while within 10 feet of the crown's wearer and able to see or hear them. Remove this effect when you leave.",
        },
      },
      {
        name: `Indorius's Crown: ${IndoriussCrown.STARE}`,
        activityMatch: IndoriussCrown.STARE,
        statuses: ["Frightened"],
        options: { transfer: false, durationSeconds: 12, expiry: "targetEnd" },
      },
      {
        name: "Master Curse: Dread of Solitude",
        changes: [helper.attackRollModeChange(-1)],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "Master tier curse: if you can't see or hear any Friendly creatures within 10 feet of you, you have Disadvantage on attack rolls and can't concentrate on spells (conjured or summoned creatures don't count). Enable this effect while it applies.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, IndoriussCrown.ASPIRANT_SPELLS.map((spell) => ({
      spell,
      charges: ({ "Compulsion": 4, "Dominate Person": 5, "Hellish Rebuke": 1 } as Record<string, number>)[spell] ?? 2,
      dc: 18,
    })));
    setItemCastCharges(data, IndoriussCrown.MASTER_SPELLS.map((spell) => ({ spell, charges: 0, dc: 18 })));
    setItemCastUses(data, { limited: IndoriussCrown.MASTER_SPELLS, period: "lr" });
    // one Long Rest use shared between the two spells, which separate activity uses can't express
    const shared = {
      activation: {
        type: "action" as const,
        value: 1,
        condition: "Master tier: once you cast Dominate Monster or Power Word Stun from the crown, neither can be cast again until you finish a Long Rest (spend the other spell's use by hand)",
      },
    };
    setItemCastDetails(data, Object.fromEntries(IndoriussCrown.MASTER_SPELLS.map((spell) => [spell, shared])));
  }

}
