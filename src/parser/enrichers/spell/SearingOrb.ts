import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * The orb's hit deals the radiant damage; the burst, hit or miss, is the separate Constitution save
 * that blinds the target and each creature within 10 feet of it until the end of that creature's next
 * turn, so the Blinded effect belongs to the save alone (DDB's text gives it to both).
 */
export default class SearingOrb extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Attack",
      // the 10 ft sphere is the burst's; the orb itself hits one creature
      targetType: "creature",
      noTemplate: true,
      data: {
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
        init: { name: "Save", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          generateDamage: false,
          generateActivation: true,
          generateConsumption: false,
          noSpellslot: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "Hit or miss, the orb explodes around the target",
          }),
        },
        overrides: {
          // the id the parser's own save had, which imported copies already carry
          id: "saveSave1IIIIIII",
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Searing Orb: Blinded",
        activityMatch: "Save",
        statuses: ["Blinded"],
        options: {
          // the end of the blinded creature's own next turn, not the caster's
          expiry: "targetEnd",
        },
      },
    ];
  }

}
