import DDBEnricherData from "../data/DDBEnricherData";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import utils from "../../../lib/Utils";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * Trollblood Potion (Monsters of Drakkenheim): for 1 minute after drinking you regain 5 Hit Points
 * at the start of each of your turns, ending early if you take Fire or Acid damage. As Troll's
 * Blood Elixir: drinking is a self-enchantment lasting the minute, whose riders are the Regenerate
 * heal (used at each turn start while it lasts) and a tracking effect, which with Midi-QOL heals at
 * each turn start (OverTime). The potion heals nothing when drunk.
 */
export default class TrollbloodPotion extends DDBEnricherData {

  static HEAL_ID = utils.namedIDStub("Regenerate", { prefix: "ddbItem" });

  static EFFECT_ID = "ddbTrollbloodPEf";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      activationType: "bonus",
      duration: { value: "1", units: "minute" },
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const midi = DDBEnricherData.AutoEffects.effectModules().midiQolInstalled;
    return [
      {
        init: { name: "Regenerate", type: DDBEnricherData.ACTIVITY_TYPES.HEAL, id: TrollbloodPotion.HEAL_ID },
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
              ? "Midi-QOL heals you at the start of each of your turns while the potion lasts; use this if it did not"
              : "At the start of each of your turns while the potion lasts; it ends early if you take Fire or Acid damage",
          }),
          targetOverride: targetPatch({ type: "self", override: true }),
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "5", types: ["healing"] }),
        },
        overrides: { noConsumeTargets: true },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Trollblood Potion",
      endName: "End Trollblood",
      effectId: TrollbloodPotion.EFFECT_ID,
      description: "You regain 5 Hit Points at the start of each of your turns for 1 minute. The effect ends early if you take Fire or Acid damage.",
      activityRiders: [TrollbloodPotion.HEAL_ID],
      riderEffect: {
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(
            "label=Trollblood Potion (Start of Turn Regeneration),turn=start,savingThrow=false,damageRoll=5,damageType=healing,killAnim=true",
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
