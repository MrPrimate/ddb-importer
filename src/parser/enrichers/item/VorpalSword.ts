import utils from "../../../lib/Utils";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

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
 * else a damage activity used after the roll (the official 2014 shape, which does not crit).
 */
export default class VorpalSword extends DDBEnricherData {

  static EXTRA_DAMAGE = /\btakes an extra (\d+d\d+|\d+) slashing damage from the hit\b/i;

  /** DDB's restriction for the extra damage, which names only the creatures that keep their heads. */
  static IMMUNE_RESTRICTION = /^Restriction: .*\bImmune to Slashing\b/i;

  /** The extra slashing damage the text gives a creature that keeps its head, on a weapon. */
  get extraDamage(): string | null {
    if (this.data.type !== "weapon") return null;
    // DDB's own text: the built description is not there yet for the activities, and later holds roll markup
    const description = (this.ddbParser as { ddbDefinition?: { description?: string | null } } | null)?.ddbDefinition?.description;
    return (description ?? "").replace(/<[^>]+>/g, " ").match(VorpalSword.EXTRA_DAMAGE)?.[1] ?? null;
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
        activationCondition: "A 20 on the attack roll against a creature that keeps its head (Immunity to Slashing damage, no head, or too big)",
        data: {
          damage: { includeBase: false, critical: { allow: false }, parts: [part] },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        generateDamage: true,
        damageParts: [part],
        // the attack's target, at the weapon's own range
        rangeOverride: null,
        targetOverride: { affects: { type: "creature", count: "1", choice: false }, template: { type: "" } } as I5eActivityTarget,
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
    if (!activities) return;
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type === "attack" && VorpalSword.IMMUNE_RESTRICTION.test(activity.name ?? "")) delete activities[id];
    }
    const extra = this.extraDamage;
    if (!extra || !this.extraAsCritical) return;
    for (const activity of Object.values(activities)) {
      if (activity.type !== "attack") continue;
      const existing = foundry.utils.getProperty(activity, "damage.critical.bonus") as string | undefined;
      foundry.utils.setProperty(activity, "damage.critical.bonus", [existing, `${extra}[slashing]`].filter(Boolean).join(" + "));
    }
  }

}
