import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";

/**
 * Keening Voice (Obojima: Tales from the Tall Grass): for 1 hour, as a Bonus Action, you can make a
 * ranged attack against a creature within 60 feet that can hear you, with your Charisma
 * (Performance) bonus as the attack bonus: 1d6 Thunder damage on a hit. Drinking is a
 * self-enchantment (see _ActiveConsumable) whose rider is the wail, usable as often as you like
 * while the potion lasts (the parse rolled the damage on drinking).
 */
export default class KeeningVoice extends DDBEnricherData {

  static WAIL = "Keening Wail";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      activationType: "bonus",
      duration: { value: "1", units: "hour" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(KeeningVoice.WAIL, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "bonus",
        activationCondition: "While the potion is active; the target is unaffected if it can't hear you",
        rangeType: "ft",
        rangeValue: 60,
        overrideRange: true,
        targetType: "creature",
        targetCount: "1",
        data: {
          attack: {
            ability: "none",
            bonus: "@skills.prf.total",
            flat: true,
            type: { value: "ranged", classification: "spell" },
          },
          damage: {
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["thunder"] })],
          },
          duration: { value: "", units: "inst", special: "", override: true },
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Keening Voice",
      endName: "End Keening Voice",
      effectId: utils.namedIDStub("Keening Voice", { prefix: "eff" }),
      description: "For 1 hour your voice resonates: as a Bonus Action, make a ranged attack against a creature within 60 feet that can hear you, using your Charisma (Performance) bonus, for 1d6 Thunder damage on a hit.",
      activityRiders: [itemActivityId(KeeningVoice.WAIL)],
    });
  }

}
