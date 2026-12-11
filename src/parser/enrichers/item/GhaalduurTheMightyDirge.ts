import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, feetRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ghaal'duur, the Mighty Dirge (Exploring Eberron), an artifact warhorn. DDB's +4 Charisma (to 24)
 * stands. The Sound of Victory, a Magic action once per Short or Long Rest (the item's use), gives
 * each ally within 600 feet that can hear it +1d4 to attack rolls and saving throws for 10 minutes,
 * 2d4 for a goblinoid; Dirge is the same blast's Charisma save against your spell save DC for every
 * enemy, which on a failure subtracts 1d4 (goblinoid 2d4) from its attack rolls and saves for 10
 * minutes. Each activity carries a goblinoid variant of its effect to apply instead. The Dragon's
 * Song's bard spell benefits and the random properties are described.
 */
export default class GhaalduurTheMightyDirge extends DDBEnricherData {

  static VICTORY = "The Sound of Victory";

  static DIRGE = "Dirge";

  static rollChanges(bonus: string): IActiveEffectChangeData[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      ...["mwak", "rwak", "msak", "rsak"].map((type) => helper.signedAddChange(bonus, 20, `system.rolls.attack.${type}.bonus`)),
      helper.signedAddChange(bonus, 20, "system.rolls.ability.save.bonus"),
    ];
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: GhaalduurTheMightyDirge.VICTORY,
      activationType: "action",
      activationCondition: "While holding the warhorn in both hands, blow it: each ally within 600 feet that can hear you. Use Dirge for the enemies",
      overrideActivation: true,
      noTemplate: true,
      data: {
        // every ally in range; DDB's parse counted one
        target: targetPatch({
          type: "ally",
          count: "",
          choice: false,
          special: "Each ally within 600 feet that can hear you",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        range: feetRange("600"),
        duration: activityDuration({ units: "minute", value: "10" }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const dirge = itemProperty(GhaalduurTheMightyDirge.DIRGE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      // the Bard spell save DC: the native Charisma DC (with spell DC bonuses), not the actor's
      // main spellcasting DC
      save: { ability: ["cha"], calculation: "cha" },
      condition: "Part of The Sound of Victory: every enemy within 600 feet that can hear you, against your Bard spell save DC",
      targetCount: "",
      range: feetRange("600"),
      data: { duration: activityDuration({ units: "minute", value: "10" }) },
    });
    foundry.utils.setProperty(dirge, "build.targetOverride.affects.type", "enemy");
    return [dirge];
  }

  override get effects(): IDDBEffectHint[] {
    const effect = (name: string, activity: string, bonus: string, description: string): IDDBEffectHint => ({
      name,
      activityMatch: activity,
      options: { transfer: false, durationSeconds: 600, expiry: null, description },
      changes: GhaalduurTheMightyDirge.rollChanges(bonus),
    });
    return [
      effect("Sound of Victory", GhaalduurTheMightyDirge.VICTORY, "+1d4", "Add 1d4 to attack rolls and saving throws. Apply this or the Goblinoid effect to an ally, not both."),
      effect("Sound of Victory (Goblinoid)", GhaalduurTheMightyDirge.VICTORY, "+2d4", "A goblinoid ally adds 2d4 to attack rolls and saving throws, in place of the 1d4 effect."),
      effect("Dirge", GhaalduurTheMightyDirge.DIRGE, "-1d4", "Subtract 1d4 from attack rolls and saving throws. Apply this or the Goblinoid effect to an enemy, not both."),
      effect("Dirge (Goblinoid)", GhaalduurTheMightyDirge.DIRGE, "-2d4", "A goblinoid enemy subtracts 2d4 from attack rolls and saving throws, in place of the 1d4 effect."),
    ];
  }

}
