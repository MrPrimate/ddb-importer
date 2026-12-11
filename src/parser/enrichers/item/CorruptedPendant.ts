import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { activityActivation, instantDuration, specialDuration, usesPatch } from "../data/ActivityShapes";

/**
 * Corrupted Pendant (Obojima: Tales from the Tall Grass): once per dawn, while wearing it, an action
 * regains Hit Points equal to a third of your Hit Point maximum, after which you can't benefit from a
 * Short Rest until the next dawn. Once used, its use returns only through a 1-hour ritual after the
 * next dawn, consuming three common potion ingredients, so the use has no recovery of its own and
 * Revitalizing Ritual gives it back.
 */
export default class CorruptedPendant extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return { data: { system: { uses: usesPatch({ recovery: [] }) } } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Revitalizing Ritual", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        addItemConsume: true,
        // a negative use cost restores the use
        itemConsumeValue: "-1",
        data: { duration: instantDuration() },
      }, {
        activationOverride: activityActivation({
          type: "hour",
          value: 1,
          condition: "After the dawn following a use: the ritual consumes three common potion ingredients (spend them by hand)",
        }),
      }),
    ];
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drain the Corruption",
      activationType: "action",
      activationCondition: "While wearing the pendant. Its use returns only through the Revitalizing Ritual, after the next dawn",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "floor(@attributes.hp.max / 3)", types: ["healing"] }),
        duration: specialDuration("No Short Rest benefits until the next dawn"),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Corrupted Pendant: Drained",
        options: {
          transfer: false,
          durationSeconds: null,
          description: "You can't benefit from a Short Rest until the next dawn. Delete this effect at dawn.",
        },
      },
    ];
  }

}
