import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { selfRange } from "../data/ActivityShapes";

/**
 * Whistle of Freedom (Humblewood Tales): each creature within 100 feet that hears the whistle has
 * Advantage on its next saving throw against a spell or effect currently affecting it, and a
 * mind-controlling effect on it ends (by hand). A creature can benefit only once every 24 hours.
 */
export default class WhistleOfFreedom extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Blow the Whistle",
      activationType: "action",
      activationCondition: "Each creature within 100 feet that can hear it, and hasn't benefited in the last 24 hours. A mind-controlling effect on a creature that hears it (such as dominate person) ends",
      overrideActivation: true,
      data: {
        range: selfRange(),
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "radius", size: "100", width: "", height: "", units: "ft" },
        } as I5eActivity["target"],
        duration: { value: "", units: "spec", special: "Until the creature's next saving throw against a spell or effect currently affecting it", override: true },
      },
    };
  }

  // the next save may not be one against a current effect, so AC5e offers it as a one-use opt-in;
  // without AC5e the Advantage ends on the next save (DAE isSave), or is removed by hand
  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Advantage on your next saving throw against a spell or effect currently affecting you. You can't benefit from the whistle again for 24 hours.";
    const options = { transfer: false, durationSeconds: null, expiry: null };
    return [
      {
        name: "Whistle of Freedom",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("optin; usesCount=1; name=Whistle of Freedom; description=A save against a spell or effect already affecting you", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
        options: { ...options, description },
      },
      {
        name: "Whistle of Freedom",
        ac5eNever: true,
        changes: DICTIONARY.actor.abilities.map((ability) => helper.abilitySaveRollModeChange(ability.value, helper.ADVANTAGE)),
        daeSpecialDurations: ["isSave"],
        options: { ...options, description: `${description} Remove this effect after that save.` },
      },
    ];
  }

}
