import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";

/**
 * Bliss (Grim Hollow Campaign Guide), imported as a consumable: taking the pellet is a
 * self-enchantment lasting 1d4 hours (see _ActiveConsumable). Its rider is Bliss Rush, the 3d10
 * Temporary Hit Points (an enchantment can't heal). While it lasts you have Immunity to the
 * Frightened condition, your Speed drops by 15 feet, you have Disadvantage on D20 Tests, and
 * creatures you force to save have Advantage (AC5e). Comedown, the DC 15 Constitution save against 1
 * Exhaustion level when the effects wear off, is not a rider, as dnd5e removes riders with the
 * enchantment; a failure is followed by Comedown: Exhaustion, raising the Exhaustion level.
 */
export default class Bliss extends DDBEnricherData {

  static RUSH = "Bliss Rush";

  static COMEDOWN = "Comedown";

  static COMEDOWN_EXHAUSTION = "Comedown: Exhaustion";

  static EFFECT_ID = "ddbBlissEffect00";

  // DDB types the pellet as a wondrous trinket, and dnd5e suppresses the transfer effects of an
  // unequipped equipment item or trinket consumable, which would hide the active rider effect
  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "consumable",
      parsingType: "consumable",
      systemType: { value: "food" },
    };
  }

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
    const drink = activeConsumableDrink({
      name: "Ingest",
      activationType: "action",
      duration: { value: "", units: "spec" },
    });
    foundry.utils.setProperty(drink, "data.duration.special", "1d4 hours");
    return drink;
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(Bliss.RUSH, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "special",
        activationCondition: "When you ingest the pellet: they last until the effects wear off, so remove any left then",
        data: {
          healing: DDBEnricherData.basicDamagePart({ number: 3, denomination: 10, types: ["temphp"] }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
      itemActivity(Bliss.COMEDOWN, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "special",
        activationCondition: "When the effects wear off (after the rolled 1d4 hours): on a failure you gain 1 Exhaustion level (use Comedown: Exhaustion)",
        data: {
          save: { ability: ["con"], dc: { calculation: "", formula: "15" } },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
      itemActivity(Bliss.COMEDOWN_EXHAUSTION, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "You fail the Comedown save: you gain 1 Exhaustion level",
        noConsumeTargets: false,
        additionalConsumptionTargets: [{ type: "attribute", target: "attributes.exhaustion", value: "-1", scaling: { mode: "", formula: "" } }],
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      ...activeConsumableEffects({
        name: "Bliss",
        drinkName: "Ingest",
        endName: "End Bliss",
        effectId: Bliss.EFFECT_ID,
        description: "For 1d4 hours: Immunity to the Frightened condition, your Speed is reduced by 15 feet, you have Disadvantage on D20 Tests, and a creature you cause to make a saving throw has Advantage on it. When the effects wear off, make the Comedown save.",
        activityRiders: [itemActivityId(Bliss.RUSH)],
        riderEffect: {
          changes: [
            helper.conditionImmunityChange("frightened"),
            helper.movementBonusChange("-15"),
            helper.attackRollModeChange(-1),
            ...DICTIONARY.actor.abilities.flatMap((ability) => [
              helper.disadvantageAbilityCheckChange(ability.value),
              helper.disadvantageAbilitySaveChange(ability.value),
            ]),
          ],
          ac5eChanges: [helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.save.advantage")],
        },
      }),
    ];
  }

}
