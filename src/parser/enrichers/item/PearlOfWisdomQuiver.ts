import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, activityRange } from "../data/ActivityShapes";

/**
 * Pearl of Wisdom Quiver (The Griffon's Saddlebag: Book One): arrows drawn from it ignore underwater
 * drawbacks (text). Once per dawn (DDB's use) a command word creates a pearl lasting 24 hours, whose
 * holder can make one Wisdom check or save with Advantage, using it up (Create Pearl: a one-use AC5e
 * opt-in, or without AC5e an Advantage effect to apply just before the chosen roll).
 */
export default class PearlOfWisdomQuiver extends DDBEnricherData {

  static PEARL = "Create Pearl";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: PearlOfWisdomQuiver.PEARL,
      activationType: "special",
      activationCondition: "Speak a command word: the quiver creates a visibly magical pearl you can keep or give to another creature. It disintegrates after 24 hours if unused",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: activityRange({ units: "touch", value: "" }),
        duration: activityDuration({ units: "hour", value: "24" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const optin = "optin; once; ability.wis; name=Pearl of Wisdom; description=the pearl turns to dust";
    return [
      {
        name: "Pearl of Wisdom",
        activityMatch: PearlOfWisdomQuiver.PEARL,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(optin, 20, "flags.automated-conditions-5e.check.advantage"),
          helper.ac5eChange(optin, 20, "flags.automated-conditions-5e.save.advantage"),
        ],
        options: {
          transfer: false,
          durationSeconds: 86400,
          description: "Holding the pearl, you can make one Wisdom check or saving throw with Advantage; the pearl then turns to dust (the opt-in is spent on use).",
        },
      },
      {
        name: "Pearl of Wisdom",
        activityMatch: PearlOfWisdomQuiver.PEARL,
        ac5eNever: true,
        changes: [
          helper.abilityCheckRollModeChange("wis", helper.ADVANTAGE),
          helper.abilitySaveRollModeChange("wis", helper.ADVANTAGE),
        ],
        options: {
          transfer: false,
          durationSeconds: 86400,
          description: "Holding the pearl, you can make one Wisdom check or saving throw with Advantage; the pearl then turns to dust. Apply this effect from the Create Pearl card just before the chosen roll, then delete it.",
        },
      },
    ];
  }

}
