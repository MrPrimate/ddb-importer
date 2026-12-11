import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activityRoll, activitySave, instantDuration, selfRange, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Stink Brew (Obojima: Tales from the Tall Grass): after you drink it, every other creature within 15
 * feet of you makes a DC 13 Constitution save or can't willingly move closer to you, for 1d4 rounds;
 * one that comes within 15 feet later saves then. Drinking is a self-enchantment (see
 * _ActiveConsumable) lasting up to 4 rounds, whose riders are Smell Duration (the 1d4 rounds, as a
 * save card has no roll button) and Stink (the save in a 15-foot emanation, used again for each late
 * arrival); a failed save applies Repelled by the Stink.
 */
export default class StinkBrew extends DDBEnricherData {

  static DURATION = "Smell Duration";

  static STINK = "Stink";

  static EFFECT_ID = utils.namedIDStub("Stink Brew", { prefix: "eff" });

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
      duration: { value: "4", units: "round" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(StinkBrew.DURATION, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "Roll once after drinking: the smell lasts this many rounds, then use End Stink Brew",
        data: {
          roll: activityRoll({ formula: "1d4", name: "Rounds" }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
      itemActivity(StinkBrew.STINK, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "special",
        activationCondition: "Each other creature within 15 feet of you after drinking, then each creature that first comes within 15 feet while the smell lasts (once per creature); Repelled ends when the smell does",
        noeffect: false,
        noTemplate: false,
        data: {
          save: activitySave({ ability: ["con"], dc: "13" }),
          range: selfRange(),
          target: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "Each other creature within 15 feet of you",
            template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "15", units: "ft" }),
            override: true,
          }),
          duration: specialDuration("While the smell lasts"),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...activeConsumableEffects({
        name: "Stink Brew",
        endName: "End Stink Brew",
        effectId: StinkBrew.EFFECT_ID,
        description: "You smell terrible for 1d4 rounds. Every other creature within 15 feet of you, or that comes within 15 feet of you while it lasts, makes a DC 13 Constitution saving throw or can't willingly move closer to you while it lasts.",
        activityRiders: [itemActivityId(StinkBrew.DURATION), itemActivityId(StinkBrew.STINK)],
      }),
      {
        name: "Repelled by the Stink",
        activityMatch: StinkBrew.STINK,
        options: {
          transfer: false,
          durationSeconds: 24,
          description: "You can't willingly move closer to the creature that drank the Stink Brew while its smell lasts (1d4 rounds; delete this effect when it ends).",
        },
      },
    ];
  }

}
