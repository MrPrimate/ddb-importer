import DDBEnricherData from "../data/DDBEnricherData";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { itemActivityId } from "./_ItemActivities";
import { activityActivation, instantDuration, selfRange, targetPatch } from "../data/ActivityShapes";

/**
 * Ichthyosis Mutagen (Abomination Vaults): for 1 minute after drinking it your AC can't be less than
 * 11 + your Dexterity modifier, you make Dexterity saves with Disadvantage (DDB's drink effect), and you
 * regain 2 Hit Points at the start of each of your turns (DDB healed a broken "+ 2" formula on
 * drinking). Creatures tracking you have Advantage on Wisdom (Survival) checks: described.
 *
 * Drinking is a self-enchantment lasting the minute (see _ActiveConsumable), so the last dose leaves
 * the item at quantity 0 and Renewing Skin stays usable as its rider. With Midi-QOL the drinker's rider
 * effect also heals at each turn start (OverTime).
 */
export default class IchthyosisMutagen extends DDBEnricherData {

  static HEAL = "Renewing Skin";

  static EFFECT_ID = "ddbIchthyosisEff";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      activationType: "bonus",
      duration: { value: "1", units: "minute" },
    });
  }

  // DDB's drink effect is rebuilt as the rider effect
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const midi = DDBEnricherData.AutoEffects.effectModules().midiQolInstalled;
    return [
      {
        init: { name: IchthyosisMutagen.HEAL, type: DDBEnricherData.ACTIVITY_TYPES.HEAL, id: itemActivityId(IchthyosisMutagen.HEAL) },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateHealing: true,
          generateConsumption: false,
          noeffect: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: midi
              ? "Midi-QOL heals you at the start of each of your turns while the mutagen lasts"
              : "At the start of each of your turns while the mutagen lasts",
          }),
          targetOverride: targetPatch({ type: "self", override: true }),
          rangeOverride: selfRange(),
          healingPart: DDBEnricherData.basicDamagePart({ bonus: "2", types: ["healing"] }),
        },
        overrides: {
          noConsumeTargets: true,
          data: { duration: instantDuration() },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Ichthyosis Mutagen",
      endName: "End Ichthyosis Mutagen",
      effectId: IchthyosisMutagen.EFFECT_ID,
      description: "Your AC can't be less than 11 + your Dexterity modifier, and you make Dexterity saving throws with Disadvantage. You regain 2 Hit Points at the start of each of your turns. Creatures have Advantage on Wisdom (Survival) checks made to track you.",
      activityRiders: [itemActivityId(IchthyosisMutagen.HEAL)],
      riderEffect: {
        changes: [
          DDBEnricherData.ChangeHelper.abilitySaveRollModeChange("dex", -1),
          // an upgrade, so a higher floor from another effect is kept (dnd5e combines them with max)
          DDBEnricherData.ChangeHelper.upgradeChange("11 + @abilities.dex.mod", 20, "system.attributes.ac.min"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(
            "label=Ichthyosis Mutagen (Renewing Skin),turn=start,savingThrow=false,damageRoll=2,damageType=healing,killAnim=true",
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

}
