import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName, itemProperty, itemUses } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Arista, Wand of the Spire (The Griffon's Saddlebag: Book Two), an artifact with 7 charges that all
 * return at dawn; a non-wizard spending the last charge rolls a d20 to keep it. Up to three variant
 * properties are active at a time, so their passive benefits are disabled transfer effects to enable:
 * +1 to spell attacks and save DCs (+2 at 9th level, +3 at 17th), see invisibility, and truesight 10
 * feet. The spells are the item-spell casts; unseen servant is at will for a 5th-level wizard, and
 * see invisibility is always on (the effect), not a cast. The parse merged the two 2-charge effects into one save;
 * they are Drilling Gust (60-foot line, Constitution, 3d6 piercing and 3d6 cold) and Siphoning
 * Vortex (15-foot radius within 60 feet, Strength, 4d6 bludgeoning), half on a success.
 */
export default class AristaWandOfTheSpire extends DDBEnricherData {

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
        template: { type: "line", size: "60", width: "5" },
        range: { value: null, units: "self" },
        noeffect: true,
      }),
      itemProperty("Siphoning Vortex", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], ...dc },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["bludgeoning"] })],
        onSave: "half",
        activationType: "action",
        charges: "2",
        condition: "Variant property (9th level). On a failure, pulled up to 10 feet toward the point; failing by 5 or more, also knocked Prone and spends its next action coughing water",
        template: { type: "radius", size: "15" },
        range: { value: "60", units: "ft" },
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
          helper.unsignedAddChange(bonus, 20, "system.bonuses.msak.attack"),
          helper.unsignedAddChange(bonus, 20, "system.bonuses.rsak.attack"),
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

  override async cleanup(): Promise<void> {
    const activities = (this.data.system?.activities ?? {}) as Record<string, I5eActivity>;
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type !== "cast") continue;
      const spell = itemCastSpellName(activity);
      if (spell === "See Invisibility") {
        delete activities[id];
      } else if (spell === "Unseen Servant") {
        activity.uses = { spent: 0, max: "", recovery: [] } as I5eActivity["uses"];
        foundry.utils.setProperty(activity, "consumption.targets", []);
        foundry.utils.setProperty(activity, "visibility.identifier", "wizard");
        foundry.utils.setProperty(activity, "visibility.level", { min: 5, max: null });
      }
    }
  }

  override get override(): IDDBOverrideData {
    // the once-a-dawn spells keep their own spent use across a re-import
    return { ...itemUses(this, "7", [{ period: "dawn", type: "recoverAll" }]), retainActivityUseSpent: true };
  }

}
