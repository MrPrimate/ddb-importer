import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Beads of Meditation (The Griffon's Saddlebag: Book Two): at will, an action ends one effect
 * charming or frightening you. Once per dawn, a monk regains 1d4 + 1 focus points, and a cleric or
 * paladin one use of Channel Divinity: one activity each, visible only to a monk, cleric or paladin
 * of the level that has the pool, giving the use back to it by identifier (Foundry clamps the spent
 * count at 0).
 */
export default class BeadsOfMeditation extends DDBEnricherData {

  /** Hidden from other characters: a visibility identifier alone hides nothing without a minimum level. */
  static channel(name: string, classIdentifier: string, level: number, target: string, value: string): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      addItemConsume: true,
      noConsumeTargets: false,
      additionalConsumptionTargets: [{ type: "itemUses", target, value, scaling: { mode: "", formula: "" } }],
      data: {
        duration: instantDuration(),
        visibility: { identifier: classIdentifier, level: { min: level, max: null } },
      },
    }, {
      activationOverride: { type: "action", value: 1, condition: "Hold onto the beads to channel your spirituality; once per dawn" },
    });
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Calm the Mind",
      activationCondition: "End one effect on yourself that is causing you to be Charmed or Frightened",
      overrideActivation: true,
      noConsumeTargets: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      // the level each class gains the pool
      BeadsOfMeditation.channel("Regain Focus Points", "monk", 2, "feat:monks-focus", "-(1d4 + 1)"),
      BeadsOfMeditation.channel("Regain Channel Divinity (Cleric)", "cleric", 2, "feat:channel-divinity-cleric", "-1"),
      BeadsOfMeditation.channel("Regain Channel Divinity (Paladin)", "paladin", 3, "feat:channel-divinity-paladin", "-1"),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
