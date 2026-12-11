import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { findSRDItemSummon, srdCreatureKey } from "../../companions/types/SRDItemSummonTable";
import { regionPlacer, regionTrigger } from "../data/RegionBuilders";
import { actionActivation, activityActivation, activityRange, durationPatch, rangePatch, specialRange, targetPatch } from "../data/ActivityShapes";

/**
 * Magic items that put a creature or an object on the map: figurines, bags of tricks, horns,
 * elemental gems and the rest of the items the dnd5e SRD packs ship with a summon activity. One
 * enricher serves them all, driven by `SRD_ITEM_SUMMONS`; the name hints that route an item here
 * are generated from that same table, so an item without an entry never reaches this.
 *
 * A summon either replaces the item's primary activity (the item does nothing else) or sits
 * beside it (Staff of the Python still attacks, Pipes of the Sewers still forces its save).
 *
 * An aura the creature gives off (the Goat of Terror) cannot live on the creature, which is a
 * stock SRD actor. It is placed from the item instead: an emanation is attached to whichever token
 * the user clicks, so the rider places it on the goat, and it fires a save kept on the item. A spell
 * the item casts at will beside the summon (the Pyrite Plesiosaurus's water breathing) is a free cast,
 * DDB's item spell or the one read from the description.
 */
export default class SRDSummonItem extends DDBEnricherData {

  /** The table entry for DDB's own name, so a character import's nickname does not change it. */
  get entry(): ISRDItemSummon | null {
    return findSRDItemSummon(this.ddbName);
  }

  get profileKeys(): IDDBSummonProfileKey[] {
    return (this.entry?.profiles ?? []).map((profile) => ({
      count: (!this.is2014 && profile.count2024) || profile.count || "1",
      name: profile.creature ? srdCreatureKey(profile.creature, this.is2014) : profile.object ?? "",
    }));
  }

  get summons(): IDDBSummonsData {
    return {
      match: {
        proficiency: false,
        attacks: false,
        saves: false,
        // the called creature is friendly to the user: it takes their token disposition, unless
        // the item says it is not under their control
        disposition: !this.entry?.uncontrolled,
      },
      bonuses: {
        ac: "",
        hp: "",
        attackDamage: "",
        saveDamage: "",
        healing: "",
      },
    };
  }

  // the elemental items' summon is the conjure elemental (2014) or summon elemental (2024) their text
  // names; another spell beside the summon (the Silver Raven's animal messenger) is still cast
  override get ignoredDescriptionSpells(): string[] {
    return ["Conjure Elemental", "Summon Elemental"];
  }

  override get type(): IDDBActivityType | null {
    return this.entry?.placement === "primary" ? DDBEnricherData.ACTIVITY_TYPES.SUMMON : null;
  }

  override get summonsFunction(): ((data: ICompanionData) => Promise<ICompanionResult>) | null {
    return this.generateSummons ? DDBImporter.lib.DDBSummonsInterface.getSRDItemSummons : null;
  }

  override get generateSummons(): boolean {
    return (this.entry?.profiles.length ?? 0) > 0;
  }

  override get activity(): IDDBActivityData | null {
    const entry = this.entry;
    if (entry?.placement !== "primary") return null;
    return {
      name: entry.activityName,
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      noTemplate: true,
      ...(entry.blankProfile ? {} : { profileKeys: this.profileKeys, summons: this.summons }),
      ...this.chargeScaling,
      ...(entry.reuseDays ? { addItemConsume: true, itemConsumeValue: "@item.uses.max" } : {}),
      ...(entry.reuseByHand ? { addItemConsume: true, itemConsumeValue: "1" } : {}),
      ...(entry.charges ? { noConsumeTargets: false, addItemConsume: true, itemConsumeValue: `${entry.charges}` } : {}),
      ...(entry.activationCondition ? { activationType: entry.activationType ?? "special", activationCondition: entry.activationCondition } : {}),
      ...(!entry.activationCondition && entry.activationType
        ? { activationType: entry.activationType, activationValue: entry.activationValue ?? 1, overrideActivation: true }
        : {}),
      // an item the official copy summons from at no cost (the Pot of Awakening spends nothing)
      ...(entry.free ? { noConsumeTargets: true } : {}),
      ...(entry.selfRange ? { rangeSelf: true } : {}),
      data: {
        // the summons settings reach the activity only with profile keys, so a blank profile takes
        // them here: the creature dropped in still takes the user's disposition
        ...(entry.blankProfile ? { summon: { mode: "", prompt: true }, profiles: [{ name: "", count: "1" }], ...this.summons } : {}),
        ...(entry.duration ? { duration: entry.duration } : {}),
        // how far away the creature appears ("within 20 feet of you")
        ...(entry.range ? { range: activityRange({ units: entry.range.units, value: String(entry.range.value) }) } : {}),
        ...(entry.rangeSpecial
          ? {
            range: specialRange(entry.rangeSpecial),
            target: targetPatch({
              type: "space",
              count: "1",
              choice: false,
              special: entry.rangeSpecial,
              override: true,
            }),
          }
          : {}),
      },
    };
  }

  override get override(): IDDBOverrideData | null {
    if (this.entry?.reuseByHand) return itemUses(this, "1");
    const days = this.entry?.reuseDays;
    if (!days) return null;
    return itemUses(this, String(days), [{ period: "day", type: "formula", formula: "1" }]);
  }

  /** One charge per creature, scaled by amount: the profile count reads the charges spent as @scaling. */
  get chargeScaling(): Partial<IDDBActivityData> {
    const max = this.entry?.chargesPerCreature?.max;
    if (!max) return {};
    return {
      noConsumeTargets: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: max,
    };
  }

  get auraActivities(): IDDBAdditionalActivity[] {
    const aura = this.entry?.aura;
    if (!aura) return [];
    const saveName = `${aura.name}: Save`;
    return [
      regionPlacer(`${aura.name}: Aura`, {
        template: { type: "radius", size: aura.size, count: "1" },
        affects: aura.affects,
        activationType: "special",
        activationCondition: aura.condition,
        duration: durationPatch({ units: "spec", special: "While the creature is ridden" }),
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({ events: aura.events, activityName: saveName, excludeSelf: true }),
        ],
      }),
      regionTrigger(saveName, {
        affects: aura.affects,
        condition: "A creature starts its turn in the aura",
        save: aura.save,
      }),
    ];
  }

  /**
   * The status DDB's text names belongs to the aura's save. Left in, the parsed effect is linked
   * to the summon as well and takes the save's place in the link before the aura's own arrives.
   */
  override get clearAutoEffects(): boolean {
    return Boolean(this.entry?.aura);
  }

  override get effects(): IDDBEffectHint[] {
    const aura = this.entry?.aura;
    if (!aura) return [];
    return [
      {
        name: aura.name,
        statuses: [aura.status],
        activityMatch: `${aura.name}: Save`,
        options: {
          transfer: false,
          durationSeconds: aura.durationSeconds,
          description: "Repeats the save at the end of each of its turns, ending the effect on a success.",
        },
      },
    ];
  }

  /**
   * The entry's at-will spell, DDB's item spell or the one read from the description, spends
   * nothing and says when it can be cast.
   */
  override async cleanup(): Promise<void> {
    const cast = this.entry?.atWillCast;
    if (!cast) return;
    setItemCastUses(this.data, { unlimited: [cast.spell] });
    setItemCastDetails(this.data, { [cast.spell]: { activation: actionActivation(cast.condition) } });
  }

  /** The entry's utility that turns the creature back into the item. */
  get revertActivities(): IDDBAdditionalActivity[] {
    const revert = this.entry?.revert;
    if (!revert) return [];
    return [itemFeature(revert.name, { activationType: revert.activationType, condition: revert.condition })];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] | null {
    const entry = this.entry;
    if (entry?.placement !== "additional") {
      const extra = [...this.auraActivities, ...this.revertActivities];
      return extra.length > 0 ? extra : null;
    }
    return [
      {
        init: {
          name: entry.activityName,
          type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
        },
        build: {
          generateSummon: true,
          generateActivation: true,
          activationOverride: activityActivation({
            type: entry.activationType ?? "action",
            value: entry.activationValue ?? 1,
            condition: entry.activationCondition ?? "",
          }),
        },
        overrides: {
          noTemplate: true,
          ...(entry.blankProfile ? {} : { profileKeys: this.profileKeys, summons: this.summons }),
          data: {
            ...(entry.blankProfile ? { summon: { mode: "", prompt: true }, profiles: [{ name: "", count: "1" }] } : {}),
            ...(entry.duration ? { duration: entry.duration } : {}),
            // without override dnd5e takes a weapon's own reach as the activity range
            ...(entry.range ? { range: rangePatch({ units: entry.range.units, value: String(entry.range.value), override: true }) } : {}),
            ...(entry.rangeSpecial
              ? {
                range: specialRange(entry.rangeSpecial),
                target: targetPatch({
                  type: "space",
                  count: "1",
                  choice: false,
                  special: entry.rangeSpecial,
                  override: true,
                }),
              }
              : {}),
          },
        },
      },
    ];
  }

}
