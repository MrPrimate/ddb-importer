import { DICTIONARY } from "../../../config/_module";
import { utils } from "../../../lib/_module";
import DDBDataUtils from "../../lib/DDBDataUtils";
import DDBEnricherData from "../data/DDBEnricherData";
import GustOfWind from "../spell/GustOfWind";
import Generic from "./Generic";
import { activityDuration, activityRange, activitySave, activityTarget, rangePatch, targetPatch } from "../data/ActivityShapes";

/** One enchantment profile of a Greater Mark's enchant activity. */
interface IGreaterMarkProfile {
  name: string;
  effectId: string;
  /** the Modify Item copy, for a Greater feat added from the compendium; omitted when an identifier cannot pick the item */
  advancementEffectId?: string;
  identifiers?: string[];
  /** how the character importer finds the items to apply it to */
  transfer: Omit<IDDBImporterTransferEnchantmentFlags, "effectId" | "activityId">;
  changes: IActiveEffectChangeData[];
  description: string;
  activityRiders?: string[];
}

/** A Greater Mark's changes to other items, carried as an enchant activity of the Greater feat. */
interface IGreaterMarkEnchantment {
  name: string;
  activityId: string;
  advancementId: string;
  /** what the enchant activity's card says it is applied to */
  target: string;
  restrictions: { type: string; allowMagical?: boolean };
  profiles: IGreaterMarkProfile[];
}

/**
 * The Greater Mark feats upgrade the parent mark's intuition die and carry DDB actions of their
 * own (Subdue Animal, Improved Warding, Mark of Inspiration), so the Generic action-to-activity
 * build has to stay on top of the die effect.
 *
 * The official module grants modified copies of the mark's spells instead; here the parts that
 * change a roll or need a use sit on the feat: Improved Healing's min3 on Cure Wounds healing
 * (AC5e, as well as the enchantment below) and the once per Long Rest modified castings of
 * Improved Hospitality and Inspired Scribing. The rest (a doubled range, extra targets, a higher spell level) are choices at the
 * casting and stay in the description.
 *
 * Three Greater Marks change other items, and carry those changes as enchantments so a compendium
 * copy brings them too: the character importer's enchantment step applies them, and a Modify Item
 * advancement applies a copy when the feat is added from the compendium. Improved Fortitude returns
 * Aberrant Dragonmark's use on a Short Rest. Improved Storm adds a free cast to Mark of Storm's Gust
 * of Wind, spending Mark of Storm's own once per Long Rest use, whose 60 ft Fly Speed is applied
 * from the spell's card and so ends with its concentration. Improved Healing makes every Cure
 * Wounds treat a 1 or 2 on its healing dice as a 3 (the `min3` die modifier; the AC5e effect stays
 * for Cure Wounds cast from elsewhere), and gives Mark of Healing's free Cure Wounds Proficiency
 * Bonus uses, which DDB does not change (seen on a live import, 2026-11-21).
 */
export default class _GreaterMarkOf extends Generic {

  // the parent feat whose `die` scale the Greater Mark raises, where its name is not the Greater
  // Mark's without "Greater "
  static PARENT_NAMES: Record<string, string> = {
    "Greater Aberrant Mark": "Aberrant Dragonmark",
  };

  get parentMarkName(): string {
    return _GreaterMarkOf.PARENT_NAMES[this.name] ?? this.name.replace("Greater ", "").trim();
  }

  // Hospitality and Scribing modify a casting once per Long Rest
  get hasLongRestUse(): boolean {
    return ["Mark of Hospitality", "Mark of Scribing"].includes(this.parentMarkName);
  }

  static IMPROVED_STORM_CAST = "Cast (Improved Storm)";

  static IMPROVED_STORM_CAST_ID = "ddbGrStormCast01";

  /** Mark of Healing's free Cure Wounds cast, as the spell grant parser names it. */
  static get HEALING_CAST_ID(): string {
    return DDBDataUtils.grantedCastActivityId("Cure Wounds", "Mark of Healing");
  }

  /** The enchantment the Greater Mark applies to the lesser item, if it changes one. */
  get lesserEnchantment(): IGreaterMarkEnchantment | null {
    if (this.isAction) return null;
    switch (this.parentMarkName) {
      case "Aberrant Dragonmark":
        return {
          name: "Improved Fortitude",
          activityId: "ddbGrAbMarkEnc01",
          advancementId: "ddbGrAbMarkAdv01",
          target: "Aberrant Dragonmark",
          restrictions: { type: "feat" },
          profiles: [{
            name: "Improved Fortitude",
            effectId: "ddbGrAbMarkEff01",
            advancementEffectId: "ddbGrAbMarkAeff1",
            identifiers: ["feat:aberrant-dragonmark"],
            transfer: { targetItemName: "Aberrant Dragonmark" },
            changes: [
              DDBEnricherData.ChangeHelper.overrideRecoveryChange([{ period: "sr", type: "recoverAll" }]),
            ],
            description: "Improved Fortitude: Aberrant Fortitude's use returns on a Short or Long Rest.",
          }],
        };
      case "Mark of Storm":
        return {
          name: "Improved Storm",
          activityId: "ddbGrStormEnch01",
          advancementId: "ddbGrStormAdv001",
          target: "Mark of Storm's Gust of Wind",
          restrictions: { type: "spell", allowMagical: true },
          profiles: [{
            name: "Improved Storm",
            effectId: "ddbGrStormEff001",
            advancementEffectId: "ddbGrStormAeff01",
            identifiers: ["spell:gust-of-wind"],
            // the character's own Gust of Wind, if any, is another copy, and Mark of Storm grants
            // Thunderclap too; every clause must match
            transfer: {
              targetItemMatches: [
                { field: "flags.ddbimporter.dndbeyond.lookupName", value: "Mark of Storm" },
                { field: "system.identifier", value: "gust-of-wind" },
              ],
            },
            changes: [],
            description: "Improved Storm: adds a cast spending Mark of Storm's free use, with a 60 ft Fly Speed.",
            activityRiders: [_GreaterMarkOf.IMPROVED_STORM_CAST_ID],
          }],
        };
      case "Mark of Healing":
        return {
          name: "Improved Healing",
          activityId: "ddbGrHealEnch001",
          advancementId: "ddbGrHealAdv0001",
          target: "Cure Wounds and Mark of Healing",
          // the free casts live on the Mark of Healing feat, the healing dice on the spells
          restrictions: { type: "", allowMagical: true },
          profiles: [
            {
              // "when you cast Cure Wounds": every copy, the character's own included
              name: "Improved Healing: Healing Dice",
              effectId: "ddbGrHealDiceE01",
              advancementEffectId: "ddbGrHealDiceA01",
              identifiers: ["spell:cure-wounds"],
              transfer: { targetItemMatches: [{ field: "system.identifier", value: "cure-wounds" }] },
              changes: [
                DDBEnricherData.ChangeHelper.addChange("min3", 20, "activities[heal].healing.modifiers"),
              ],
              description: "Improved Healing: treat any 1 or 2 on this spell's healing dice as a 3.",
            },
            {
              // Mark of Healing's free Cure Wounds is usually its Cast activity (AdvancementHelper),
              // matched only where that activity exists so no partial activity is written. A cast
              // activity's cached spell copy is the compendium's, so its healing dice get min3 only
              // from the AC5e effect
              name: "Improved Healing: Free Casts",
              effectId: "ddbGrHealCastE01",
              transfer: {
                targetItemMatches: [
                  { field: "flags.ddbimporter.originalName", value: "Mark of Healing" },
                  { field: `_source.system.activities.${_GreaterMarkOf.HEALING_CAST_ID}.type`, value: "cast" },
                ],
              },
              changes: [
                DDBEnricherData.ChangeHelper.overrideChange("@prof", 20, `system.activities.${_GreaterMarkOf.HEALING_CAST_ID}.uses.max`),
              ],
              description: "Improved Healing: Mark of Healing casts Cure Wounds without a spell slot a number of times equal to your Proficiency Bonus.",
            },
            {
              // where the world's spell compendium has no Cure Wounds the grant is a spell copy
              // instead, the one DDB marks as cast without a slot. An identifier cannot tell either
              // free cast from the slot copy, so a compendium copy of the feat applies them by hand
              name: "Improved Healing: Free Casts (Spell)",
              effectId: "ddbGrHealUsesE01",
              transfer: {
                targetItemMatches: [
                  { field: "flags.ddbimporter.dndbeyond.lookupName", value: "Mark of Healing" },
                  { field: "system.identifier", value: "cure-wounds" },
                  { field: "flags.ddbimporter.dndbeyond.usesSpellSlot", value: false },
                ],
              },
              changes: [
                DDBEnricherData.ChangeHelper.overrideChange("@prof", 20, "system.uses.max"),
              ],
              description: "Improved Healing: cast Mark of Healing's Cure Wounds without a spell slot a number of times equal to your Proficiency Bonus.",
            },
          ],
        };
      // no default
    }
    return null;
  }

  /** DDB ships actions named after some benefits (Improved Fortitude), which the profile must not link. */
  static enchantActivityName(enchantment: IGreaterMarkEnchantment): string {
    return `Apply ${enchantment.name}`;
  }

  get lesserEnchantActivity(): IDDBAdditionalActivity[] {
    const enchantment = this.lesserEnchantment;
    if (!enchantment) return [];
    return [{
      id: enchantment.activityId,
      init: { name: _GreaterMarkOf.enchantActivityName(enchantment), type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT },
      build: {
        generateActivation: true,
        generateTarget: true,
        generateConsumption: false,
        activationOverride: {
          type: "special",
          value: null,
          condition: `Applied to ${enchantment.target} on import; apply to it by hand otherwise`,
        },
        targetOverride: targetPatch({ type: "object" }),
      },
      overrides: {
        noConsumeTargets: true,
        noTemplate: true,
        data: {
          duration: activityDuration({ units: "perm", concentration: false }),
          restrictions: enchantment.restrictions,
        },
      },
    }];
  }

  /**
   * The free Improved Storm cast the enchantment rides onto Gust of Wind: the spell's line save
   * and region, without a slot, spending Mark of Storm's use. It is hidden on the feat.
   */
  get improvedStormCast(): IDDBAdditionalActivity[] {
    if (this.isAction || this.parentMarkName !== "Mark of Storm") return [];
    return [{
      id: _GreaterMarkOf.IMPROVED_STORM_CAST_ID,
      init: { name: _GreaterMarkOf.IMPROVED_STORM_CAST, type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
      build: {
        generateActivation: true,
        generateSave: true,
        generateConsumption: false,
        activationOverride: { type: "action", value: 1, condition: "" },
        saveOverride: activitySave({ ability: ["str"], calculation: "spellcasting" }),
      },
      overrides: {
        noConsumeTargets: true,
        // a feat's activity defaults to spending a slot, which it would once it rides on the spell
        removeSpellSlotConsume: true,
        addItemConsume: true,
        itemConsumeTargetName: `feat:${DDBDataUtils.featureIdentifier("Mark of Storm")}`,
        data: {
          duration: activityDuration({ units: "minute", value: "1", concentration: true }),
          range: activityRange({ units: "self", value: "" }),
          target: activityTarget({
            type: "creature",
            template: { type: "line", size: "60", width: "10" },
          }),
          behaviors: GustOfWind.castBehaviors(false),
        },
      },
    }];
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      ...this.lesserEnchantActivity,
      ...this.improvedStormCast,
      ...this.benefitActivities,
    ];
  }

  get benefitActivities(): IDDBAdditionalActivity[] {
    switch (this.parentMarkName) {
      case "Mark of Hospitality":
        // the ability is chosen with the feat and DDB records no pick, so one activity each
        return DICTIONARY.actor.abilities.filter((a) => ["int", "wis", "cha"].includes(a.value)).map(({ value: ability, long }) => ({
          init: {
            name: `Improved Hospitality (${utils.capitalize(long)})`,
            type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
          },
          build: {
            generateActivation: true,
            generateTarget: true,
            generateRange: true,
            generateHealing: true,
            generateConsumption: true,
            activationOverride: { type: "special", value: null, condition: "You cast Purify Food and Drink and modify it" },
            targetOverride: targetPatch({
              type: "creature",
              choice: true,
              special: "Creatures of your choice within 30 feet",
            }),
            rangeOverride: rangePatch({ units: "ft", value: "30" }),
            healingPart: DDBEnricherData.basicDamagePart({ customFormula: `@prof + @abilities.${ability}.mod`, types: ["temphp"] }),
          },
          overrides: { addItemConsume: true },
        }));
      case "Mark of Scribing":
        return [{
          init: { name: "Inspired Scribing", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
          build: {
            generateActivation: true,
            generateTarget: true,
            generateRange: true,
            generateConsumption: true,
            activationOverride: { type: "special", value: null, condition: "You cast Comprehend Languages and modify it" },
            targetOverride: targetPatch({
              type: "ally",
              count: "3",
              choice: true,
              special: "Willing creatures you can see",
            }),
            rangeOverride: rangePatch({ units: "ft", value: "30" }),
          },
          overrides: { addItemConsume: true },
        }];
      // no default
    }
    return [];
  }

  override get override(): IDDBOverrideData | null {
    if (this.isAction) return null;
    const enchantment = this.lesserEnchantment;
    const transfers = (enchantment?.profiles ?? []).map((profile) => ({
      ...profile.transfer, effectId: profile.effectId, activityId: enchantment!.activityId,
    }));
    const transfer = transfers.length > 0 && !this.ddbParser.isMuncher
      ? { flags: { ddbimporter: { transferEnchantment: transfers.length === 1 ? transfers[0] : transfers } } }
      : null;
    if (!this.hasLongRestUse && !transfer) return null;
    return {
      ...(this.hasLongRestUse
        ? { uses: this._getUsesWithSpent({ type: "feat", name: this.ddbParser.originalName, max: "1", period: "lr" }) }
        : {}),
      ...(transfer ? { data: transfer } : {}),
    };
  }

  override get additionalAdvancements(): I5eAdvancement[] {
    const enchantment = this.lesserEnchantment;
    const changes = (enchantment?.profiles ?? [])
      .filter((profile) => profile.advancementEffectId && profile.identifiers)
      .map((profile) => ({ effectId: profile.advancementEffectId!, identifiers: profile.identifiers! }));
    if (!enchantment || changes.length === 0) return [];
    return [
      DDBEnricherData.AdvancementBuilder.buildModifyItem({
        id: enchantment.advancementId,
        name: enchantment.name,
        level: 0,
        changes,
      }),
    ];
  }

  /** The enchantment profiles, and the copies the Modify Item advancement applies. */
  get lesserEnchantEffects(): IDDBEffectHint[] {
    const enchantment = this.lesserEnchantment;
    if (!enchantment) return [];
    const effects = enchantment.profiles.flatMap((profile) => {
      const riders = profile.activityRiders ?? [];
      const effect: IDDBEffectHint = {
        name: profile.name,
        type: "enchant",
        activityMatch: _GreaterMarkOf.enchantActivityName(enchantment),
        options: {
          durationSeconds: null,
          expiry: null,
          description: profile.description,
        },
        changes: profile.changes,
        data: {
          _id: profile.effectId,
          system: { magical: false },
          ...(riders.length > 0 ? { flags: { ddbimporter: { activityRiders: riders, effectRiders: [] } } } : {}),
        },
      };
      if (!profile.advancementEffectId) return [effect];
      const copy = DDBEnricherData.modifyItemEffectCopy(effect, profile.advancementEffectId);
      // the advancement's copy has no activity profile, so dnd5e 6.1 reads its riders from the
      // effect. dnd5e 6.0's Modify Item brings no riders at all (dnd5e #6357), so there a Greater
      // Mark of Storm added from the compendium needs Apply Improved Storm used by hand
      if (riders.length > 0) foundry.utils.setProperty(copy, "data.system.rider.activities", riders);
      return [effect, copy];
    });
    if (this.parentMarkName === "Mark of Storm") {
      effects.push({
        name: "Improved Storm: Fly Speed",
        activityMatch: _GreaterMarkOf.IMPROVED_STORM_CAST,
        options: {
          transfer: false,
          description: "Greater Mark of Storm: apply to yourself for a Fly Speed of 60 feet while the spell lasts.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly"),
        ],
      });
    }
    return effects;
  }

  override get effects(): IDDBEffectHint[] {
    const parentName = this.parentMarkName;
    const id = DDBDataUtils.featureIdentifier(parentName);
    const effects: IDDBEffectHint[] = [
      {
        options: {
          transfer: true,
          durationSeconds: undefined,
        },
        data: {
          duration: {
            value: null,
            expiry: null,
            expired: undefined,
          },
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("6", 20, `system.scale.${id}.die.faces`),
        ],
      },
    ];
    if (parentName === "Mark of Healing") {
      effects.push({
        name: "Improved Healing",
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "When you cast Cure Wounds, treat any 1 or 2 on a healing die as a 3.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("modifier=min3; isHeal && item.identifier === 'cure-wounds'", 20, "flags.automated-conditions-5e.damage.modifier"),
        ],
      });
    }
    effects.push(...this.lesserEnchantEffects);
    if (parentName === "Mark of Handling") {
      // the text-built Frightened effect (until the start of your next turn) is Subdue Animal's
      // alone, not every benefit's: merge into it rather than adding a second one
      effects.push({
        name: "Subdue Animal: Frightened",
        noCreate: true,
        activityMatch: "Subdue Animal",
      });
    }
    return effects;
  }

}
