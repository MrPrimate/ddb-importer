import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, damagePatch } from "../data/ActivityShapes";

/**
 * A failed Dexterity save deals 2d8 Fire and 2d8 Necrotic or Radiant (chosen at the cast; DDB had
 * Necrotic only) and sets the target burning: the slot-free Lingering Flames deals the damage again
 * at the start of each of its turns. The target, or a creature within its reach, can take an action
 * for a Repeat Save, ending the spell on a success (midi: an action save OverTime).
 */
export default class ConsumingPyre extends DDBEnricherData {

  static damageParts(): I5eDamagePart[] {
    return [
      DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "fire", scalingMode: "none", scalingNumber: null }),
      DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["necrotic", "radiant"], scalingMode: "none", scalingNumber: null }),
    ];
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        damage: damagePatch({ onSave: "half", parts: ConsumingPyre.damageParts() }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Lingering Flames",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The start of each of the burning creature's turns",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: ConsumingPyre.damageParts(),
        },
        overrides: { data: { sort: 2 } },
      }),
      repeatSave("dex", "An action by the burning creature, or by a creature within its reach; a success ends the spell"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Consuming Pyre: Burning",
        activityMatch: "Cast",
        options: {
          description: "You take the damage again at the start of each of your turns. You, or a creature within your reach, can take an action to let you repeat the Dexterity save, ending the spell on a success. A creature killed by this damage is reduced to ash.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "action", saveAbility: "dex", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
