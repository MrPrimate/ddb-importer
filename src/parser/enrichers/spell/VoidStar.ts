import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, damagePatch, targetPatch } from "../data/ActivityShapes";

/**
 * The hit deals 6d12 necrotic. Hit or miss, the target takes 3d12 more at the end of its next turn
 * (DDB's data puts both parts on the attack, so a hit rolled them together) and the caster regains
 * that much: the heal rolls 0 and the damage dealt is entered as its situational bonus, since dnd5e
 * cannot pass a damage total to a heal.
 */
export default class VoidStar extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Attack",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({ number: 6, denomination: 12, type: "necrotic", scalingMode: "whole", scalingNumber: 1 }),
          ],
        }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Later Damage", type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE },
        build: {
          generateDamage: true,
          generateActivation: true,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "At the end of the target's next turn, hit or miss",
          }),
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 3, denomination: 12, type: "necrotic", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        overrides: {
          targetType: "creature",
        },
      },
      {
        init: { name: "Regain Hit Points", type: DDBEnricherData.ACTIVITY_TYPES.HEAL },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateHealing: true,
          generateConsumption: false,
          noSpellslot: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "Equal to the Later Damage dealt (enter it as the situational bonus)",
          }),
          targetOverride: targetPatch({ type: "self", override: true }),
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"], scalingMode: "none" }),
        },
      },
    ];
  }

}
