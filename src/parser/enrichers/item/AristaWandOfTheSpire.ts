import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemCastSpellName, itemProperty, itemUses } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";
import { activityTemplate, feetRange, selfRange } from "../data/ActivityShapes";

/**
 * Arista, Wand of the Spire (The Griffon's Saddlebag: Book Two), an artifact with 7 charges that all
 * return at dawn; a non-wizard spending the last charge rolls a d20 to keep it. Up to three variant
 * properties are active at a time, so their passive benefits are disabled transfer effects to enable:
 * +1 to spell attacks and save DCs (+2 at 9th level, +3 at 17th), see invisibility, and truesight 10
 * feet. The spells are the item-spell casts; unseen servant is at will for a 5th-level wizard,
 * banishment needs a 9th-level wizard and the charge list a 13th-level one, whose 4-charge fog cloud
 * (a 1-mile sphere) is a second cast beside the once-a-dawn one. Magic missile is one cast per spell
 * level, each visible at the character levels that cast it (2nd from 9th, 3rd from 13th). See invisibility is always on (the
 * effect), not a cast. The parse merged the two 2-charge effects into one save;
 * they are Drilling Gust (60-foot line, Constitution, 3d6 piercing and 3d6 cold) and Siphoning
 * Vortex (15-foot radius within 60 feet, Strength, 4d6 bludgeoning), half on a success.
 */
export default class AristaWandOfTheSpire extends DDBEnricherData {

  static WIZARD_LEVEL: Record<string, number> = {
    "Unseen Servant": 5,
    "Banishment": 9,
    "Nystul's Magic Aura": 13,
    // the SRD spellings, when the compendium holds only those
    "Arcanist's Magic Aura": 13,
    "Private Sanctum": 13,
    "Dimension Door": 13,
    "Etherealness": 13,
    "Guards and Wards": 13,
    "Mordenkainen's Private Sanctum": 13,
    "Teleport": 13,
  };

  static #wizardOnly(activity: I5eActivity, level: number): void {
    foundry.utils.setProperty(activity, "visibility.identifier", "wizard");
    foundry.utils.setProperty(activity, "visibility.level", { min: level, max: null });
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const dc = { calculation: "spellcasting" };
    return [
      itemProperty("Drilling Gust", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], ...dc },
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["piercing"] }),
          DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["cold"] }),
        ],
        onSave: "half",
        activationType: "action",
        charges: "2",
        condition: "Variant property (9th level). On a failure, pushed 15 feet away from you; failing by 5 or more, also knocked Prone",
        template: activityTemplate({ type: "line", size: "60", width: "5" }),
        range: selfRange(),
        noeffect: true,
      }),
      itemProperty("Siphoning Vortex", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], ...dc },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["bludgeoning"] })],
        onSave: "half",
        activationType: "action",
        charges: "2",
        condition: "Variant property (9th level). On a failure, pulled up to 10 feet toward the point; failing by 5 or more, also knocked Prone and spends its next action coughing water",
        template: activityTemplate({ type: "radius", size: "15" }),
        range: feetRange("60"),
        noeffect: true,
      }),
      lastChargeCheck("If you aren't a wizard, after spending the last charge; on a 1, the wand vanishes to its vault (remove it manually)"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const bonus = "min(3, 1 + floor((@details.level - 1) / 8))";
    const variant = { transfer: true, disabled: true, durationSeconds: null, expiry: null };
    return [
      {
        name: "Arista: Arcane Mastery",
        changes: [
          helper.unsignedAddChange(bonus, 20, "system.bonuses.spell.dc"),
          helper.unsignedAddChange(bonus, 20, "system.rolls.attack.msak.bonus"),
          helper.unsignedAddChange(bonus, 20, "system.rolls.attack.rsak.bonus"),
        ],
        options: { ...variant, description: "Variant property (5th level): +1 to spell attack rolls and spell save DC, +2 at 9th level and +3 at 17th. Enable it while active." },
      },
      {
        name: "Arista: See Invisibility",
        // the spell sees invisible creatures in line of sight; the token's detection needs a range
        tokenChanges: helper.detectionModeChanges("seeInvisibility", 1000),
        options: { ...variant, description: "Variant property (9th-level wizard): always under the effects of see invisibility. Enable it while active." },
      },
      {
        name: "Arista: Truesight",
        changes: [helper.upgradeChange("10", 20, "system.attributes.senses.ranges.truesight")],
        options: { ...variant, description: "Variant property (13th level): truesight out to 10 feet while holding the wand. Enable it while active." },
      },
    ];
  }

  /**
   * A copy of a parsed cast as a second activity, with an id stable across re-imports; null when the
   * item already has it.
   */
  static #copyCast(activities: Record<string, I5eActivity>, source: I5eActivity, name: string): I5eActivity | null {
    if (Object.values(activities).some((activity) => activity.name === name)) return null;
    const id = utils.namedIDStub(name, { prefix: "ddbItem" });
    const copy = foundry.utils.deepClone(source);
    Object.assign(copy, { _id: id, name });
    activities[id] = copy;
    return copy;
  }

  override async cleanup(): Promise<void> {
    const activities = (this.data.system?.activities ?? {}) as Record<string, I5eActivity>;
    let fogCloud: I5eActivity | undefined;
    let magicMissile: I5eActivity | undefined;
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type !== "cast") continue;
      const spell = itemCastSpellName(activity);
      if (spell === "See Invisibility") {
        delete activities[id];
        continue;
      }
      if (spell === "Fog Cloud" && !fogCloud) fogCloud = activity;
      if (spell === "Magic Missile" && !magicMissile) magicMissile = activity;
      if (spell === "Unseen Servant") {
        activity.uses = { spent: 0, max: "", recovery: [] } as I5eActivity["uses"];
        foundry.utils.setProperty(activity, "consumption.targets", []);
      }
      const level = AristaWandOfTheSpire.WIZARD_LEVEL[spell];
      if (level) AristaWandOfTheSpire.#wizardOnly(activity, level);
    }
    // the description names fog cloud twice, and the parse keeps the once-a-dawn cast
    const sphere = fogCloud ? AristaWandOfTheSpire.#copyCast(activities, fogCloud, "Fog Cloud (1-Mile Sphere)") : null;
    if (fogCloud && sphere) {
      sphere.uses = { spent: 0, max: "", recovery: [] } as I5eActivity["uses"];
      foundry.utils.setProperty(sphere, "consumption.targets", [
        { type: "itemUses", target: "", value: "4", scaling: { mode: "", formula: "" } },
      ]);
      // the condition reaches the cast spell only through an activation override
      foundry.utils.setProperty(sphere, "activation", {
        ...fogCloud.activation,
        condition: "A 1-mile-radius sphere that remains for the spell's duration",
        override: true,
      });
      // the spell's own 20-foot sphere would be placed otherwise
      foundry.utils.setProperty(sphere, "target", {
        override: true,
        affects: { count: "", type: "", choice: false, special: "" },
        template: { count: "", contiguous: false, type: "sphere", size: "5280", width: "", height: "", units: "ft" },
      });
      AristaWandOfTheSpire.#wizardOnly(sphere, 13);
    }
    // magic missile rises with the wielder's character level (no class identifier, so dnd5e reads
    // the total level): 1st level below 9th, 2nd from 9th, 3rd from 13th
    if (magicMissile && !magicMissile.visibility?.level?.max) {
      const tiers = [
        { name: "Magic Missile (2nd Level)", spellLevel: 2, min: 9, max: 12 },
        { name: "Magic Missile (3rd Level)", spellLevel: 3, min: 13, max: null },
      ];
      for (const tier of tiers) {
        const copy = AristaWandOfTheSpire.#copyCast(activities, magicMissile, tier.name);
        if (!copy) continue;
        foundry.utils.setProperty(copy, "spell.level", tier.spellLevel);
        foundry.utils.setProperty(copy, "visibility.level", { min: tier.min, max: tier.max });
      }
      foundry.utils.setProperty(magicMissile, "visibility.level", { min: null, max: 8 });
    }
  }

  override get override(): IDDBOverrideData {
    // the once-a-dawn spells keep their own spent use across a re-import
    return { ...itemUses(this, "7", [{ period: "dawn", type: "recoverAll" }]), retainActivityUseSpent: true };
  }

}
