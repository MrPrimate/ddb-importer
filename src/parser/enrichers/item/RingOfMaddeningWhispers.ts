import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Ring of Maddening Whispers (World of Warcraft: Icecrown Citadel): Dominate Monster (level 9, DC 19)
 * once per dawn (DDB's cast). Whenever a creature succeeds on its save against that spell, you take
 * 5d10 psychic and are Incapacitated until the end of your next turn: DDB's damage activity, which
 * targeted a creature, now hits you and applies the condition.
 */
export default class RingOfMaddeningWhispers extends DDBEnricherData {

  static BACKLASH = "Maddening Whispers";

  override get activity(): IDDBActivityData {
    return {
      name: RingOfMaddeningWhispers.BACKLASH,
      activationType: "special",
      activationCondition: "Whenever a creature makes a successful saving throw against the Dominate Monster cast from the ring",
      overrideActivation: true,
      targetType: "self",
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ring of Maddening Whispers: Incapacitated",
        activityMatch: RingOfMaddeningWhispers.BACKLASH,
        statuses: ["Incapacitated"],
        options: { transfer: false, durationSeconds: null, expiry: "sourceEnd", description: "Assailed by a chorus of babbling whispers until the end of your next turn." },
      },
    ];
  }

}
