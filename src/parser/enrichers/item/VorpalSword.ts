import utils from "../../../lib/Utils";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { damagePatch, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The vorpal weapons (Vorpal Sword and DDB's per-weapon copies) and Snicker-Snack: the weapon ignores
 * resistance to slashing damage, a dnd5e 6.1 damage rule scoped to rolls made with it. DDB's 2024
 * copies carry their +3 twice, as the magic bonus and as an untyped "additional" damage modifier the
 * parser turns into a flat "+ 3" part; that part is dropped, as the bonus already adds it.
 *
 * On a 20 against a creature that keeps its head, the text's extra slashing damage (30 in 2024, 6d8
 * in 2014) lands with the hit. DDB's 2024 copies restrict it to the immunity wording alone, which the
 * parser makes an attack on any hit; that attack goes. As the parser treats natural-twenty damage, it
 * is the attacks' critical bonus with natural-twenty-damage-as-critical on (the official 2024 shape),
 * else a damage activity used after the roll (the official 2014 shape, which does not crit, unlike the
 * parser's own natural-twenty rolls). As a critical bonus it needs no attunement and lands on any
 * critical hit (a Champion's 19), as the parser's natural-twenty bonuses and the official copy do.
 */
export default class VorpalSword extends DDBEnricherData {

  static EXTRA_DAMAGE = /\btakes\s+an\s+extra\s+(\d+d\d+|\d+)\s+slashing\s+damage\s+from\s+the\s+hit\b/i;

  /** DDB's restriction for the extra damage, which names only the creatures that keep their heads. */
  static IMMUNE_RESTRICTION = /^Restriction: .*\bImmune to Slashing\b/i;

  /**
   * The extra slashing damage the text gives a creature that keeps its head, on a weapon; DDB's
   * restricted modifier when the text has other wording.
   */
  get extraDamage(): string | null {
    if (this.data.type !== "weapon") return null;
    const definition = (this.ddbParser as {
      ddbDefinition?: { description?: string | null; grantedModifiers?: IDDBModifier[] };
    } | null)?.ddbDefinition;
    // DDB's own text: the built description is not there yet for the activities, and later holds roll markup
    const text = (definition?.description ?? "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;|&#160;|&#xa0;|\u00a0/gi, " ");
    const read = text.match(VorpalSword.EXTRA_DAMAGE)?.[1];
    if (read) return read;
    const modifier = definition?.grantedModifiers?.find((mod) => mod.type === "damage" && mod.subType === "slashing"
      && (/\bImmune to Slashing\b/i).test(mod.restriction ?? ""));
    // dice, then the value, then the fixed value, as the item parser's getDamageParts reads a damage modifier
    const dice = (modifier?.dice ?? modifier?.die)?.diceString?.trim();
    if (dice) return dice;
    const flat = modifier?.value || modifier?.fixedValue;
    return flat ? `${flat}` : null;
  }

  get extraAsCritical(): boolean {
    return utils.getSetting<boolean>("natural-twenty-damage-as-critical");
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const extra = this.extraDamage;
    if (!extra || this.extraAsCritical) return [];
    const [number, denomination] = extra.includes("d") ? extra.split("d").map(Number) : [null, null];
    const part = number && denomination
      ? DDBEnricherData.basicDamagePart({ number, denomination, type: "slashing" })
      : DDBEnricherData.basicDamagePart({ bonus: extra, type: "slashing" });
    return [
      itemActivity("Vorpal: Extra Damage", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "special",
        activationCondition: "After a 20 on the attack roll, when the target takes the extra damage instead of losing its head",
        data: {
          damage: damagePatch({ includeBase: false, critical: false, parts: [part] }),
          duration: instantDuration(),
        },
      }, {
        generateDamage: true,
        damageParts: [part],
        // the attack's target, at the weapon's own range
        rangeOverride: null,
        targetOverride: targetPatch({ type: "creature", count: "1", choice: false, template: templatePatch({ type: "" }) }),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { magicalBonus?: number | null; activities?: Record<string, I5eActivity> };
        const bonus = Number(system.magicalBonus);
        if (!bonus) return;
        for (const activity of Object.values(system.activities ?? {})) {
          const damage = (activity as I5eAttackActivity).damage;
          if (activity.type !== "attack" || !damage?.parts) continue;
          damage.parts = damage.parts.filter((part) => !(part.custom?.enabled
            && !part.types?.length
            && (part.custom.formula ?? "").replace(/\s+/g, "") === `+${bonus}`));
        }
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return DDBEnricherData.damageRuleEffect(
      `${this.data.name}: Ignore Slashing Resistance`,
      DDBEnricherData.ChangeHelper.ignoreResistanceChanges("slashing", { conditions: this.selfIdentifierFilter }),
    );
  }

  override async cleanup(): Promise<void> {
    const activities = foundry.utils.getProperty(this.data, "system.activities") as Record<string, I5eActivity> | undefined;
    const extra = this.extraDamage;
    // with no amount the restriction attack stays, as the only place the damage is
    if (!activities || !extra) return;
    // only the slashing extra's attack: other damage sharing the restriction, untyped damage included,
    // keeps its own
    const slashingOnly = (activity: I5eActivity) => {
      const parts = (activity as { damage?: { parts?: I5eDamagePart[] } }).damage?.parts ?? [];
      return parts.length > 0 && parts.every((part) => {
        const types = [...(part.types ?? [])];
        return types.length === 1 && types[0] === "slashing";
      });
    };
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type === "attack" && VorpalSword.IMMUNE_RESTRICTION.test(activity.name ?? "") && slashingOnly(activity)) {
        delete activities[id];
      }
    }
    if (!this.extraAsCritical) return;
    for (const activity of Object.values(activities)) {
      if (activity.type !== "attack") continue;
      const existing = foundry.utils.getProperty(activity, "damage.critical.bonus") as string | undefined;
      foundry.utils.setProperty(activity, "damage.critical.bonus", [existing, `${extra}[slashing]`].filter(Boolean).join(" + "));
    }
  }

}
