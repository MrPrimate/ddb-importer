import DDBEnricherData from "../../data/DDBEnricherData";
import { castSpellPatch, enchantRestrictions, specialActivation } from "../../data/ActivityShapes";

/**
 * Necromancer (AU 2024) level 6: Animate Dead is always prepared and can be cast once per Long
 * Rest without a spell slot. The free cast is this activity; DDB's slot-less copy of the spell is
 * dropped by FEATURE_SPELLS_IGNORE while the always-prepared copy stays in the spellbook.
 * Undead Fortitude and Withering Strike become an enchantment on a spell's summons (extra HP of
 * Intelligence modifier plus half the wizard level, and at least 1 necrotic damage on each
 * attack), applied to Animate Dead on import and by hand to other spells that raise Undead. It
 * replaces DDB's two reminder actions. The cast from the free use builds its own spell copy, so
 * it does not carry the enchantment, and the extra spell level is left to the caster.
 *
 * The 2014 School of Necromancy feature of the same name keeps DDB's reminder activity and gets the
 * same enchantment with its own benefits: extra HP equal to the wizard level, and the proficiency
 * bonus added to damage. Its extra corpse for Animate Dead is left to the caster.
 */
export default class UndeadThralls extends DDBEnricherData {

  static ACTIVITY_ID = "ddbUndThrallEn01";

  static EFFECT_ID = "ddbUndThrallEf01";

  // the Modify Item advancement's own copy of the enchantment, linked to no activity
  static ADVANCEMENT_EFFECT_ID = "ddbUndThrallAe01";

  static ADVANCEMENT_ID = "ddbUndThrallAdv1";

  /** The 2014 feature is its DDB action activities; the AU cast sits alongside them. */
  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  /** The 2024 DDB actions are the two reminders the enchantment replaces. */
  override get builtFeaturesFromActionFilters(): string[] {
    return this.is2024 ? ["Undead Thralls"] : [];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        id: UndeadThralls.ACTIVITY_ID,
        init: {
          name: "Spell Improvements",
          type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          activationOverride: specialActivation("Applied to Animate Dead on import; apply to other spells that create or summon Undead by hand"),
        },
        overrides: {
          targetType: "self",
          noConsumeTargets: true,
          data: {
            restrictions: enchantRestrictions({ type: "spell", allowMagical: true }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    const wizardLevels = `@classes.${this.classIdentifier("Wizard")}.levels`;
    const effect: IDDBEffectHint = {
      name: "Undead Thralls",
      type: "enchant",
      activityMatch: "Spell Improvements",
      changes: this.is2014
        ? [
          DDBEnricherData.ChangeHelper.addChange(wizardLevels, 20, "activities[summon].bonuses.hp"),
          DDBEnricherData.ChangeHelper.addChange("@prof", 20, "activities[summon].bonuses.attackDamage"),
        ]
        : [
          DDBEnricherData.ChangeHelper.addChange(
            `@abilities.int.mod + floor(${wizardLevels} / 2)`,
            20,
            "activities[summon].bonuses.hp",
          ),
          DDBEnricherData.ChangeHelper.addChange(
            "max(@abilities.int.mod, 1)[necrotic]",
            20,
            "activities[summon].bonuses.attackDamage",
          ),
        ],
      options: {
        description: this.is2014
          ? "Undead Thralls: Undead the spell creates gain extra Hit Points and add your Proficiency Bonus to their damage."
          : "Undead Fortitude and Withering Strike: summoned Undead gain extra HP and deal extra Necrotic damage.",
      },
      data: {
        _id: UndeadThralls.EFFECT_ID,
      },
    };
    return [effect, DDBEnricherData.modifyItemEffectCopy(effect, UndeadThralls.ADVANCEMENT_EFFECT_ID)];
  }

  override get type(): IDDBActivityType | null {
    return this.is2024 ? DDBEnricherData.ACTIVITY_TYPES.CAST : null;
  }

  override get activity(): IDDBActivityData | null {
    if (this.is2014) return null;
    return {
      addSpellUuid: "Animate Dead",
      addItemConsume: true,
      noSpellslot: true,
      data: {
        spell: castSpellPatch({ spellbook: true }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this.is2014
        ? undefined
        : this._getSpellUsesWithSpent({
          type: "class",
          name: "Undead Thralls",
          max: "1",
          period: "lr",
        }),
      data: this.ddbParser.isMuncher
        ? {}
        : {
          flags: {
            ddbimporter: {
              transferEnchantment: {
                targetItemName: "Animate Dead",
                effectId: UndeadThralls.EFFECT_ID,
                activityId: UndeadThralls.ACTIVITY_ID,
              },
            },
          },
        },
    };
  }

  /**
   * In the compendium path the enchantment reaches the Animate Dead the wizard knows when the
   * feature arrives, through a Modify Item advancement; an import applies it itself.
   */
  override get additionalAdvancements(): I5eAdvancement[] {
    if (this.isAction) return [];
    return [
      this.modifyItemAdvancement({
        id: UndeadThralls.ADVANCEMENT_ID,
        name: "Undead Thralls: Animate Dead",
        level: this.featureLevel(6),
        effectId: UndeadThralls.ADVANCEMENT_EFFECT_ID,
        identifiers: ["spell:animate-dead"],
      }),
    ];
  }

}
