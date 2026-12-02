import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The vorpal weapons (Vorpal Sword and DDB's per-weapon 2024 copies) and Snicker-Snack: the weapon
 * ignores resistance to slashing damage, a dnd5e 6.1 damage rule scoped to rolls made with it. DDB's
 * 2024 copies carry their +3 twice, as the magic bonus and as an untyped "additional" damage
 * modifier the parser turns into a flat "+ 3" part; that part is dropped, as the bonus already adds it.
 */
export default class VorpalSword extends DDBEnricherData {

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

}
