import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub, itemFeature, itemProperty } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Psilocybin Kwikitrippiae (Heliana's Guide to Monster Hunting: Part 2): eating the mushroom (an
 * action, one from the stack) puts you under the confusion spell for 10 minutes, a Confused effect with the
 * spell's behaviour described. Shake It Off is the DC 15 Constitution save at the end of each minute
 * that ends it; Clarity, when it ends, gives Advantage on Wisdom saving throws for 1 hour. DDB granted
 * that Advantage as a passive effect of carrying the mushroom.
 */
export default class PsilocybinKwikitrippiae extends DDBEnricherData {

  static EAT = "Eat";

  static CLARITY = "Clarity";

  override get documentStub(): IDDBDocumentStub {
    return consumableStub("food");
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: PsilocybinKwikitrippiae.EAT,
      activationType: "action",
      activationCondition: "Within an hour of the mushroom being picked",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: activityDuration({ units: "minute", value: "10" }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Shake It Off", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: "15" },
        condition: "The end of each minute while confused by the mushroom: on a success, the effect ends",
        selfTarget: true,
        noeffect: true,
      }),
      itemFeature(PsilocybinKwikitrippiae.CLARITY, {
        condition: "The mushroom's confusion ends",
        duration: activityDuration({ units: "hour", value: "1" }),
        effects: true,
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Confused",
        activityMatch: PsilocybinKwikitrippiae.EAT,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "As the confusion spell: you can't take reactions, and at the start of each of your turns roll a d10 for your behaviour (1, move in a random direction; 2-6, no move or action; 7-8, a melee attack against a random creature in reach; 9-10, act normally). Make the Shake It Off save at the end of each minute.",
        },
      },
      {
        name: "Psilocybin Kwikitrippiae: Clarity",
        activityMatch: PsilocybinKwikitrippiae.CLARITY,
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Advantage on Wisdom saving throws." },
        changes: [helper.advantageAbilitySaveChange("wis")],
      },
    ];
  }

  // eating spends one from the stack, kept at quantity 0 so the Shake It Off save and Clarity outlive the last mushroom
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
