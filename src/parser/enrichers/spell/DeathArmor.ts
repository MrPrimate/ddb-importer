import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Cast gives the touched creature Advantage on Death Saving Throws (and, with Aura Effects, the
 * inky aura that marks enemies within 5 feet of it). Retaliate is the necrotic damage dealt to an
 * attacker, used once per turn when one within 5 feet hits the creature with a melee attack.
 */
export default class DeathArmor extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Retaliate",
      removeSpellSlotConsume: true,
      noConsumeTargets: true,
      activationType: "special",
      activationCondition: "Once per turn, when a creature within 5 feet of the target hits it with a melee attack roll",
      overrideActivation: true,
      targetType: "creature",
      noTemplate: true,
      data: {
        sort: 2,
        duration: durationPatch({ units: "inst", concentration: false, override: true }),
        range: rangePatch({ units: "ft", value: 5, override: true }),
        target: targetPatch({ count: "1" }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Cast",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateAttack: false,
          generateDamage: false,
          onsave: false,
          generateTarget: true,
          generateRange: true,
          generateActivation: true,
          generateConsumption: true,
          generateDuration: true,
        },
        overrides: {
          data: {
            sort: 1,
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Death Armor",
        activityMatch: "Cast",
        options: {
          durationSeconds: 3600,
          description: "Advantage on Death Saving Throws. Once per turn, a creature within 5 feet that hits this creature with a melee attack roll takes the caster's Retaliate damage.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageDeathSaveChange(),
        ],
      },
      {
        name: "Inky Aura (Death Armor)",
        options: {},
        activityMatch: "Cast",
        auraeffectsOnly: true,
        auraeffects: {
          applyToSelf: false,
          bestFormula: "",
          canStack: false,
          collisionTypes: ["move"],
          combatOnly: false,
          disableOnHidden: true,
          distanceFormula: "5",
          disposition: -1,
          evaluatePreApply: true,
          overrideName: "",
          script: "",
        },
      },
    ];
  }

}
