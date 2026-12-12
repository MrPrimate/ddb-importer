import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityDuration, damagePatch, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Gloves of Soul Catching (Candlekeep Mysteries): Constitution 20 (DDB's modifier), and after an
 * unarmed strike hits, an extra 2d10 force damage, then either hit points equal to the force damage
 * dealt (0 plus the amount entered as the situational bonus, as no formula knows the damage after
 * resistances) or Advantage on one attack roll, ability check or saving throw before the end of
 * your next turn (an AC5e opt-in spent on one roll, or the roll modes until the effect is deleted).
 */
export default class GlovesOfSoulCatching extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      name: "Soul Catching",
      activationType: "special",
      activationCondition: "After you hit with an unarmed strike; then choose hit points or Advantage",
      allowCritical: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: specialRange("The creature your unarmed strike hit"),
        duration: instantDuration(),
        damage: damagePatch({
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["force"] })],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const heal = itemProperty("Soul Catching: Regain Hit Points", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      condition: "Instead of Advantage: regain hit points equal to the force damage dealt (enter it as the situational bonus)",
      selfTarget: true,
      noeffect: true,
      data: { duration: instantDuration() },
    });
    return [
      {
        ...heal,
        build: {
          ...heal.build,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }),
        },
      },
      itemFeature("Soul Catching: Advantage", {
        condition: "Instead of hit points: Advantage on one attack roll, ability check or saving throw before the end of your next turn",
        duration: activityDuration({ units: "round", value: "1", special: "Until you use it or the end of your next turn" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const abilities = DICTIONARY.actor.abilities.map((ability) => ability.value);
    const description = "Advantage on one attack roll, ability check or saving throw before the end of your next turn.";
    return [
      {
        name: "Soul Catching: Advantage",
        activityMatch: "Soul Catching: Advantage",
        ac5eOnly: true,
        options: { transfer: false, expiry: "sourceEnd", description },
        // opted into on one roll; once spent, AC5e deletes the effect
        ac5eChanges: ["attack", "check", "save"].map((roll) =>
          helper.ac5eChange("optin; once; name=Soul Catching", 20, `flags.automated-conditions-5e.${roll}.advantage`),
        ),
      },
      {
        name: "Soul Catching: Advantage",
        activityMatch: "Soul Catching: Advantage",
        ac5eNever: true,
        options: { transfer: false, expiry: "sourceEnd", description: `${description} Delete the effect once you use it.` },
        changes: [
          helper.advantageAttackChange(),
          // per ability: the actor-level check and save modes do nothing on an actor with no stored rolls.ability
          ...abilities.map((ability) => helper.advantageAbilityCheckChange(ability)),
          ...abilities.map((ability) => helper.advantageAbilitySaveChange(ability)),
          helper.advantageDeathSaveChange(),
          helper.concentrationRollModeChange(helper.ADVANTAGE),
        ],
      },
    ];
  }

}
