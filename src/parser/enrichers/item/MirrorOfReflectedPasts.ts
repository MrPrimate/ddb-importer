import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Mirror of Reflected Pasts (Dragonlance: Shadow of the Dragon Queen): activated as an action it
 * hovers until deactivated (an action, or your attunement ending); once deactivated it can't be
 * activated again until the next dawn (the item's use, spent on deactivation so the lockout starts
 * then; Activate Mirror spends nothing and its condition says to check the use). A non-Construct creature
 * other than you that sees its reflection within 30 feet makes the parsed DC 15 Wisdom save or is
 * paralyzed until the mirror is deactivated or it can't see the mirror, repeating the save at the end
 * of each of its turns (a midi OverTime save); a success or the effect ending gives 24 hours' immunity.
 */
export default class MirrorOfReflectedPasts extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Reflection Save",
      activationType: "special",
      activationCondition: "A non-Construct creature other than you that sees its reflection in the activated mirror within 30 feet of it; after a success or the effect ending it is immune for 24 hours",
      noConsumeTargets: true,
      targetType: "creature",
      noTemplate: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: specialDuration("Until the mirror is deactivated or the creature can't see it"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Activate Mirror", {
        activationType: "action",
        condition: "Not while the mirror's use is spent (deactivated since the last dawn). Holding it upright, speak its command word: it hovers in the air until deactivated, and can then be destroyed but not moved",
        duration: { value: "", units: "spec", special: "Until deactivated" },
      }),
      itemFeature("Deactivate Mirror", {
        activationType: "action",
        condition: "Speak the command word again (or your attunement ends: spend the use by hand): the mirror floats to the ground and can't be activated again until the next dawn",
        charges: "1",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Mirror of Reflected Pasts: Paralyzed",
      activityMatch: "Reflection Save",
      statuses: ["Paralyzed"],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Paralyzed, seeing idealized memories in the mirror, until it is deactivated or you can no longer see it. Repeat the DC 15 Wisdom save at the end of each of your turns, ending the effect on a success.",
      },
      midiChanges: [
        DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "wis", dc: 15 }),
      ],
    }];
  }

}
