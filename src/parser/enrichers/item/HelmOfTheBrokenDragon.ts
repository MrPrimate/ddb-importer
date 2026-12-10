import DDBEnricherData from "../data/DDBEnricherData";
import { DICTIONARY } from "../../../config/_module";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Helm of the Broken Dragon (The Griffon's Saddlebag: Book Two): psychic resistance (DDB's effect)
 * and Disadvantage on Insight checks against you (AC5e, when the checker targets you). Your breath
 * weapon deals psychic damage and calls for a Wisdom save instead; a creature that fails is also
 * affected as by bane for 1 minute (a utility applying the bane penalties to attacks and every saving
 * throw, as the failed save is the breath weapon's own), repeating the save at the end of each turn
 * (a save at your breath weapon's DC, 8 + Constitution modifier + proficiency). DDB's 1-minute
 * utility is replaced. The curse is a flaw.
 */
export default class HelmOfTheBrokenDragon extends DDBEnricherData {

  static WHISPERS = "Maddening Whispers";
  static REPEAT = "Shake Off the Whispers";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      // the failed save is the breath weapon's own, so this applies the effect without a second save
      itemProperty(HelmOfTheBrokenDragon.WHISPERS, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "When a creature fails the Wisdom saving throw against your psychic breath weapon: it is affected as by the bane spell for 1 minute",
        template: "creature",
        targetCount: "",
        range: { value: null, units: "spec", special: "Creatures that failed the save against your breath weapon" },
        data: { duration: activityDuration({ units: "minute", value: "1" }) } as Partial<I5eActivity>,
      }),
      itemProperty(HelmOfTheBrokenDragon.REPEAT, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "At the end of each of its turns, an affected creature repeats the saving throw against your breath weapon DC, ending the whispers on itself on a success",
        save: { ability: ["wis"], calculation: "con" },
        range: { value: null, units: "spec", special: "A creature affected by the whispers" },
        noeffect: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        noCreate: true,
        options: {
          description: "Resistance to psychic damage; creatures have Disadvantage on Wisdom (Insight) checks against you. Your breath weapon deals psychic damage and calls for a Wisdom saving throw.",
        },
        ac5eChanges: [helper.ac5eChange("skill.ins", 20, "flags.automated-conditions-5e.grants.check.disadvantage")],
      },
      {
        name: HelmOfTheBrokenDragon.WHISPERS,
        activityMatch: HelmOfTheBrokenDragon.WHISPERS,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Affected as by bane: subtract 1d4 from attack rolls and saving throws. Repeat the Wisdom saving throw at the end of each of your turns, ending the effect on a success.",
        },
        changes: [
          ...["mwak", "rwak", "msak", "rsak"].map((type) => helper.signedAddChange("-1d4", 20, `system.rolls.attack.${type}.bonus`)),
          ...DICTIONARY.actor.abilities.map((ability) => helper.signedAddChange("-1d4", 20, `system.abilities.${ability.value}.save.roll.bonus`)),
          helper.signedAddChange("-1d4", 20, "system.attributes.death.roll.bonus"),
        ],
      },
    ];
  }

}
