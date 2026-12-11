import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieDamageActivities } from "./_HitDiceSpell";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Grim Hollow blood magic: four Hit Point Dice are spent with the slot, and a hit with the melee
 * spell attack deals those dice plus 4d8 (1d8 more per slot level above 4th) as Necrotic damage,
 * one attack per die size. A kill lets the caster take one dark blessing for 10 minutes (Dark
 * Blessing, pick one effect; midi asks for one). Unbreakable's size increase and Temporary Hit Points each turn, and
 * the extra Radiant damage every blessing brings, are by hand.
 */
export default class DarkSacrament extends DDBEnricherData {

  static BLESSING_TEXT = "When you take Radiant damage, you take an extra 1d4 Radiant damage. The blessing ends early if you drop to 0 Hit Points.";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieDamageActivities({
        name: "Cast Spell",
        count: 4,
        type: "necrotic",
        attack: true,
        attackData: { type: "melee", classification: "spell" },
        extraParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, type: "necrotic", scalingMode: "whole", scalingNumber: 1 })],
        target: targetPatch({ type: "creature", count: "1", choice: false, special: "", template: templatePatch(), override: true }),
        range: rangePatch({ units: "ft", value: "5", override: true }),
      }),
      slotFreeActivity({
        name: "Dark Blessing",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The spell's damage reduces the creature to 0 Hit Points: choose one blessing",
        }),
        target: SELF_TARGET,
        build: { generateRange: true, rangeOverride: SELF_RANGE },
        overrides: { data: { sort: 10, midiProperties: { chooseEffects: true } } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dark Blessing: Unassailable",
        activityMatch: "Dark Blessing",
        options: {
          durationSeconds: 600,
          description: `You have Advantage on all saving throws. ${DarkSacrament.BLESSING_TEXT}`,
        },
        changes: [DDBEnricherData.ChangeHelper.ruleAdvantageChange("save")],
      },
      {
        name: "Dark Blessing: Unbreakable",
        activityMatch: "Dark Blessing",
        options: {
          durationSeconds: 600,
          description: `Your size increases by one category, you gain Temporary Hit Points equal to your Constitution modifier (minimum 1) at the start of each of your turns, and your weapon attacks deal an extra 1d4 damage. ${DarkSacrament.BLESSING_TEXT}`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1d4", 20, "system.rolls.damage.mwak.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("1d4", 20, "system.rolls.damage.rwak.bonus"),
        ],
      },
      {
        name: "Dark Blessing: Unerring",
        activityMatch: "Dark Blessing",
        options: {
          durationSeconds: 600,
          description: `Your Proficiency Bonus increases by 2. ${DarkSacrament.BLESSING_TEXT}`,
        },
        changes: [DDBEnricherData.ChangeHelper.addChange("2", 20, "system.attributes.prof")],
      },
    ];
  }

}
