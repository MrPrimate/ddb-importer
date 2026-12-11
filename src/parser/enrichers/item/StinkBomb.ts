import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, activityTarget, activityTemplate, feetRange } from "../data/ActivityShapes";

/**
 * Stink Bomb (Tal'Dorei Campaign Setting Reborn): primed and thrown up to 30 feet as an action, it
 * explodes at the start of your next turn: creatures within 20 feet make a DC 12 Constitution save or
 * are Poisoned for 1 minute, repeating the save at the end of each of their turns (a midi OverTime
 * save). A placed sphere, spending one from the stack.
 */
export default class StinkBomb extends DDBEnricherData {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      addItemConsume: true,
      activationCondition: "It explodes at the start of your next turn",
      data: {
        range: feetRange("30"),
        target: activityTarget({
          type: "creature",
          template: activityTemplate({ count: "1", type: "sphere", size: "20" }),
          prompt: true,
        }),
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Stink Bomb: Poisoned",
      statuses: ["Poisoned"],
      options: { transfer: false, durationSeconds: 60, description: "Poisoned. Repeat the DC 12 Constitution save at the end of each of your turns, ending the effect on a success." },
      midiChanges: [
        DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: 12 }),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
