import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { attackPatch, bonusActivation, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Double-Bladed Scimitar (Wayfinder's Guide to Eberron): after attacking with it as part of the
 * Attack action on your turn, a bonus action makes a melee attack with it dealing 1d4 slashing
 * instead of 2d4 (plus the attack's ability modifier). The attacks are instantaneous (the parse
 * read the turn).
 */
export default class DoubleBladedScimitar extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { data: { duration: instantDuration() } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const name = "Bonus Attack";
    const parts = [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "@mod", types: ["slashing"] })];
    return [{
      init: { name, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: utils.namedIDStub(name, { prefix: "ddbItem" }) },
      build: {
        generateAttack: true,
        generateDamage: true,
        generateActivation: true,
        generateConsumption: false,
        includeBaseDamage: false,
        damageParts: parts,
        activationOverride: bonusActivation("Immediately after attacking with it as part of the Attack action on your turn"),
        noeffect: true,
      },
      overrides: {
        noConsumeTargets: true,
        noeffect: true,
        allowCritical: true,
        data: {
          attack: attackPatch({ type: "melee", classification: "weapon" }),
          damage: damagePatch({ includeBase: false, parts }),
          duration: instantDuration(),
        },
      },
    }];
  }

}
