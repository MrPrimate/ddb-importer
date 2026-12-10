import DDBEnricherData from "../data/DDBEnricherData";
import { specialRange } from "../data/ActivityShapes";

/**
 * Second Fiddle (The Griffon's Saddlebag: Book Two): +3 to Charisma (Performance) checks made with it
 * (an opt-in, in place of DDB's +3 to every Performance check). For a bard holding it, when a creature
 * other than you that can see and hear you rolls a Bardic Inspiration die, your reaction lets it reroll
 * the die and use either result, once per dawn (DDB's item use).
 */
export default class SecondFiddle extends DDBEnricherData {

  static NAME = "Second Fiddle: Performance";

  override get activity(): IDDBActivityData {
    return {
      name: "Encore Note",
      activationType: "reaction",
      activationCondition: "You're a bard holding the fiddle, and a creature other than you that can see and hear you rolls a Bardic Inspiration die (before or after the roll, before the GM says whether it succeeds): it can roll the die again and use either result",
      targetType: "creature",
      targetCount: "1",
      data: {
        range: specialRange("A creature that can see and hear you"),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "+3 to Charisma (Performance) checks made with the fiddle.";
    return [
      {
        name: SecondFiddle.NAME,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("optin; skill.prf; bonus=3; name=Second Fiddle; description=A Performance check made with the fiddle", 20, "flags.automated-conditions-5e.skill.bonus"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: SecondFiddle.NAME,
        ac5eNever: true,
        changes: [helper.unsignedAddChange("3", 20, "system.skills.prf.roll.bonus")],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect while you play it.` },
      },
    ];
  }

  // DDB's only effect grants the +3 to every Performance check
  override get clearAutoEffects(): boolean {
    return true;
  }

}
