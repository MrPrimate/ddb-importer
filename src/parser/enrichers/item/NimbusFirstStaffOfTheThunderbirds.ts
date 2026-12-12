import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import SRDSummonItem from "./SRDSummonItem";
import { itemActivity, itemCastSpellName, itemFeature, itemProperty, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { attackPatch, bonusActivation, classLevelVisibility, damagePatch, feetRange, instantDuration, itemUsesTarget, limitedUses, specialRange, visibilityPatch } from "../data/ActivityShapes";

/**
 * Nimbus, First Staff of the Thunderbirds (The Griffon's Saddlebag: Book Two), an artifact: a +1 magic
 * quarterstaff (DDB's; its attack a melee weapon attack where DDB made it a spell attack) whose
 * attacks can instead be a 30-foot ranged spell attack using Wisdom, 1d6 bludgeoning (Gale Strike, with
 * d8 and d10 versions for Storm's Might shown from 9th and 17th level). Up to three variant properties
 * are active at a time, chosen at attunement and after a long rest, so passive ones are disabled
 * transfer effects to enable and the rest are gated by character level (activity visibility takes a
 * single identifier, so "druid or ranger" is left to the wielder):
 * - broom of flying (a 50-foot fly speed); shillelagh at will as a bonus action (5th level);
 * - DDB's charge casts, each an action, 8 charges with 1d6 + 2 back at dawn: create or destroy water,
 *   fog cloud, misty step, sleet storm and 2nd-level thunderwave (5th), lightning bolt, shatter,
 *   spirit guardians and wind wall (13th), chain lightning, cloudkill, cone of cold, control weather
 *   and fly, or fly at 6th level for 6 charges (17th). Each further charge property adds 8 charges
 *   and 1d6 + 2 recovery, by hand;
 * - Storm's Might (9th): +2 to attack and damage with the staff, +3 at 17th, and Gale Strike's die a
 *   d8 or d10; Storm Strike (9th): the first target hit on each of your turns takes 1d6 cold,
 *   lightning or thunder; Storm Ward (13th): resistance to one of those; Wind Spirits (17th): Dash as
 *   a bonus action;
 * - at 20th level a druid or ranger has every property, and a ranger can summon a roc by an 8-hour
 *   ritual (the SRD summon table's Roc), again only once it is dismissed or dies (30 days after a
 *   death), restored by hand.
 */
export default class NimbusFirstStaffOfTheThunderbirds extends SRDSummonItem {

  static GALE = "Gale Strike";

  /** The character level each charge-list spell needs. */
  static SPELL_LEVEL: Record<string, number> = {
    "Shillelagh": 5,
    "Create or Destroy Water": 5,
    "Fog Cloud": 5,
    "Misty Step": 5,
    "Sleet Storm": 5,
    "Thunderwave": 5,
    "Lightning Bolt": 13,
    "Shatter": 13,
    "Spirit Guardians": 13,
    "Wind Wall": 13,
    "Chain Lightning": 17,
    "Cloudkill": 17,
    "Cone of Cold": 17,
    "Control Weather": 17,
    "Fly": 17,
  };

  static FLY_6TH = "Fly (6th Level)";

  /** Shows a variant property's activity from a character level up. */
  static #fromLevel(activity: IDDBAdditionalActivity, level: number): IDDBAdditionalActivity {
    foundry.utils.setProperty(activity, "overrides.data.visibility.level", { min: level, max: null });
    return activity;
  }

  /** DDB parses the staff's own attack as a spell attack, from the special ranged attack's wording. */
  override get activity(): IDDBActivityData {
    return {
      data: {
        attack: attackPatch({ type: "melee", classification: "weapon" }),
        damage: damagePatch({ includeBase: true, parts: [] }),
      },
    };
  }

  /** Gale Strike with a die size; the larger dice are Storm's Might's, shown from 9th and 17th level. */
  static #gale(denomination: number, level?: { min: number; max: number | null }): IDDBAdditionalActivity {
    const name = denomination === 6 ? NimbusFirstStaffOfTheThunderbirds.GALE : `${NimbusFirstStaffOfTheThunderbirds.GALE} (d${denomination})`;
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      activationType: "action",
      activationCondition: denomination === 6
        ? "In place of an attack with the staff: a gust of magical wind. With Storm's Might active, use the d8 (d10 from 17th level) version"
        : "In place of an attack with the staff, with the Storm's Might variant property active: a gust of magical wind",
      // attacks are exempt from the default attunement gate
      requireMagic: true,
      data: {
        attack: attackPatch({ ability: "wis", type: "ranged", classification: "spell" }),
        // dnd5e adds the staff's bonus to the attack roll, but to damage only on a base damage part
        damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination, bonus: "@mod + @item.magicalBonus", types: ["bludgeoning"] })] }),
        range: feetRange("30"),
        duration: instantDuration(),
        ...(level ? { visibility: visibilityPatch({ minLevel: level.min, maxLevel: level.max }) } : {}),
      } as Partial<I5eActivity>,
      targetType: "creature",
      targetCount: "1",
    }, {
      generateAttack: true,
      generateRange: false,
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const gale = [
      NimbusFirstStaffOfTheThunderbirds.#gale(6),
      NimbusFirstStaffOfTheThunderbirds.#gale(8, { min: 9, max: 16 }),
      NimbusFirstStaffOfTheThunderbirds.#gale(10, { min: 17, max: null }),
    ];
    const roc = (super.additionalActivities ?? []).map((summon) => {
      foundry.utils.setProperty(summon, "build.activationOverride", {
        type: "hour",
        value: 8,
        condition: "Variant property (20th-level ranger): an ancient Rocborne ritual. The roc is friendly to you and your companions, has an Intelligence of 6 and understands one language you speak. Usable again once you dismiss it (an action) or it dies, 30 days after a death: restore the use by hand",
      });
      // one use of its own, restored by hand; the staff's charges are for its spells
      foundry.utils.mergeObject(summon.overrides as object, {
        noConsumeTargets: true,
        addActivityConsume: true,
        data: { uses: limitedUses({ max: "1" }), visibility: classLevelVisibility("ranger", 20) },
      });
      return summon;
    });
    return [
      ...gale,
      NimbusFirstStaffOfTheThunderbirds.#fromLevel(itemProperty("Storm Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["cold", "lightning", "thunder"] })],
        condition: "Variant property (9th level): the first target you hit with the staff on each of your turns (pick the damage type)",
        range: specialRange("The creature hit"),
        noeffect: true,
        data: { duration: instantDuration() },
      }), 9),
      NimbusFirstStaffOfTheThunderbirds.#fromLevel(itemFeature("Wind Spirits", {
        activationType: "bonus",
        condition: "Variant property (17th level), while holding the staff: take the Dash action as wind spirits usher you forward",
      }), 17),
      ...roc,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const variant = { transfer: true, disabled: true, durationSeconds: null, expiry: null };
    // +1 more from 9th level, +2 from 17th, on top of DDB's +1
    const might = "min(2, floor(max(0, @details.level - 1) / 8))";
    // the staff's attacks, Gale Strike's spell attack included, but not Storm Strike's damage
    const self = [{ k: "roll.attack.classification", o: "in", v: ["weapon", "spell"] }, this.selfIdentifierFilter];
    return [
      {
        name: "Nimbus: Broom of Flying",
        changes: [helper.upgradeChange("50", 20, "system.attributes.movement.speeds.fly")],
        options: { ...variant, description: "Variant property: the staff can be used as a broom of flying (a flying speed of 50 feet while you ride it). Enable this effect while you ride it." },
      },
      {
        name: "Nimbus: Storm's Might",
        changes: [
          helper.ruleBonusChange("attack", might, { conditions: self }),
          helper.ruleBonusChange("damage", might, { conditions: self }),
        ],
        options: { ...variant, description: "Variant property (9th level): your bonus to attack and damage rolls with the staff is +2, +3 from 17th level, and Gale Strike's die becomes a d8 (a d10 from 17th level). Enable it while active." },
      },
      ...["cold", "lightning", "thunder"].map((type) => ({
        name: `Nimbus: Storm Ward (${utils.capitalize(type)})`,
        changes: [helper.damageResistanceChange(type)],
        options: { ...variant, description: `Variant property (13th level): while holding the staff, resistance to ${type} damage (one type, changed after a long rest). Enable the chosen one while active.` },
      })),
    ];
  }

  /** The roc's use is restored by hand, so a re-import must not restore it. */
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: ["Summon Roc"] };
  }

  /** A copy of a parsed cast as a second activity, with an id stable across re-imports. */
  static #copyCast(activities: Record<string, I5eActivity>, source: I5eActivity, name: string): I5eActivity | null {
    if (Object.values(activities).some((activity) => activity.name === name)) return null;
    const id = utils.namedIDStub(name, { prefix: "ddbItem" });
    const copy = foundry.utils.deepClone(source);
    Object.assign(copy, { _id: id, name });
    activities[id] = copy;
    return copy;
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    setItemCastUses(this.data, { unlimited: ["Shillelagh"] });
    setItemCastDetails(this.data, {
      "Shillelagh": { activation: bonusActivation("Variant property (5th level), while holding the staff") },
      "Thunderwave": { level: 2 },
    });
    // the staff casts its charge spells as an action, whatever their own casting time
    const tier = (level: number) => ({
      type: "action" as const,
      value: 1,
      condition: `Variant property (${level}th-level druid or ranger), while holding the staff. Each charge property gives the staff 8 more charges and 1d6 + 2 more back at dawn: raise its uses and recovery by hand`,
    });
    setItemCastDetails(this.data, Object.fromEntries(Object.entries(NimbusFirstStaffOfTheThunderbirds.SPELL_LEVEL)
      .filter(([spell]) => spell !== "Shillelagh")
      .map(([spell, level]) => [spell, { activation: tier(level) }])));
    const activities = (this.data.system?.activities ?? {}) as Record<string, I5eActivity>;
    let fly: I5eActivity | undefined;
    for (const activity of Object.values(activities)) {
      if (activity.type !== "cast") continue;
      const spell = itemCastSpellName(activity);
      const level = NimbusFirstStaffOfTheThunderbirds.SPELL_LEVEL[spell];
      if (level) foundry.utils.setProperty(activity, "visibility.level", { min: level, max: null });
      if (spell === "Fly" && !fly) fly = activity;
    }
    const sixth = fly ? NimbusFirstStaffOfTheThunderbirds.#copyCast(activities, fly, NimbusFirstStaffOfTheThunderbirds.FLY_6TH) : null;
    if (sixth) {
      foundry.utils.setProperty(sixth, "spell.level", 6);
      foundry.utils.setProperty(sixth, "consumption.targets", [
        itemUsesTarget("6"),
      ]);
    }
  }

}
