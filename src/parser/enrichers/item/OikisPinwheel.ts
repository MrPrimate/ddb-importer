import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, feetRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Oiki's Pinwheel (Obojima: Tales from the Tall Grass): as an action it is spun and set on the ground;
 * each hostile creature within 120 feet that can see it makes a DC 15 Wisdom save or is Stunned while
 * it spins (1 minute, or as long as a strong wind blows), repeating the save at the end of each of its
 * turns. Its magic then moves to another pinwheel, so it works once. Spin places a 120-foot sphere on
 * the pinwheel, not around you, and spends the one use (the parse had no use and an area around you).
 * The Stunned effect lasts the minute, with midi's end-of-turn save; without midi, and for a pinwheel
 * kept spinning by a strong wind, its description says what to do by hand.
 */
export default class OikisPinwheel extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Spin",
      activationType: "action",
      activationCondition: "Set the spinning pinwheel on the ground. Stunned creatures repeat the save at the end of each of their turns; the condition ends when the pinwheel stops (1 minute, longer in a strong wind), and its magic moves to another pinwheel",
      overrideActivation: true,
      overrideTarget: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        range: feetRange("5"),
        target: targetPatch({
          type: "enemy",
          count: "",
          choice: false,
          special: "hostile creature that can see the pinwheel",
          template: templatePatch({ count: "1", contiguous: false, type: "sphere", size: "120", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Oiki's Pinwheel: Stunned",
      statuses: ["Stunned"],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Stunned while the pinwheel spins. Repeat the DC 15 Wisdom save at the end of each of your turns, ending the effect on a success. It ends when the pinwheel stops: after 1 minute, or when the strong wind keeping it spinning dies (extend this effect by hand while it lasts).",
      },
      midiChanges: [
        DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "wis", dc: 15 }),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
