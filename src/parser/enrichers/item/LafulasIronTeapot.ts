import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";
import BestowCurse from "../spell/BestowCurse";
import { activityDuration, damagePatch, specialActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Lafula's Iron Teapot (Obojima: Tales from the Tall Grass): tea brewed in it carries a curse the
 * maker picks from Bestow Curse's options, six portions a pot. A creature that drinks it is cursed for
 * 1 year or until the curse is removed, and can't take a second curse from the tea. The pot brews
 * once a month. Brew Tea spends the pot's one use (restored by hand a month later: dnd5e has no
 * monthly recovery) and offers Bestow Curse's effects (its ability curses, Attacks, Actions and
 * Resilience), the brewer's one choice for the whole pot applied to each of up to six drinkers and
 * lasting a year (the tray would apply any of them, so the condition names the rule). The maker owns the
 * pot, so the effects' origin is the curser they name, and the spell's "the caster" reads as the
 * tea's maker. Curse Damage is the free roll of the Resilience curse's extra 1d8 Necrotic, as the
 * spell's own Curse Damage activity.
 */
export default class LafulasIronTeapot extends DDBEnricherData {

  static BREW = "Brew Tea";

  static CURSE_DAMAGE = "Curse Damage";

  override get activity(): IDDBActivityData {
    return {
      name: LafulasIronTeapot.BREW,
      activationType: "special",
      activationCondition: "Choose one Bestow Curse effect for the whole pot and apply only that effect, to each of up to six creatures that drink a portion; a creature already under a curse from the tea can't take a different one. The pot can't brew again for 1 month: restore its use by hand",
      overrideActivation: true,
      overrideTarget: true,
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        target: targetPatch({
          type: "creature",
          count: "6",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "year", value: "1", special: "Or until the curse is removed" }),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(LafulasIronTeapot.CURSE_DAMAGE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        targetType: "creature",
        targetCount: "1",
        rangeType: "any",
        data: {
          damage: damagePatch({
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["necrotic"] })],
          }),
        } as Partial<I5eActivity>,
      }, {
        activationOverride: specialActivation("You deal damage with an attack roll or a spell to a creature under Lafula's Curse: Resilience from your tea"),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return BestowCurse.curseEffects(false).map(({ hint }) => ({
      ...hint,
      name: `Lafula's Curse: ${(hint.name ?? "").replace(/^Cursed /, "")}`,
      activityMatch: LafulasIronTeapot.BREW,
      options: {
        ...(hint.options ?? {}),
        transfer: false,
        durationSeconds: 31536000,
        description: `${(hint.options?.description ?? "Disadvantage on ability checks and saving throws with this ability.").replace(/the caster/g, "the tea's maker")} From Lafula's Iron Teapot: lasts 1 year or until the curse is removed, and the drinker can't be affected by a different curse from the tea.`,
      },
    }));
  }
}
