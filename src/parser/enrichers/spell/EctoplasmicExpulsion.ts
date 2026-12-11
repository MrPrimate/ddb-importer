import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The cast ends the target's Charmed and Frightened effects and any possession, which is done by
 * hand. The effect lasts the spell's 10 minutes and gives the target Advantage on saves against the
 * expelled spells and effects. No key can name those sources, and a save against a new Charmed or
 * Frightened source gets no Advantage, so with AC5e every save is an opt-in.
 */
export default class EctoplasmicExpulsion extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "One creature you can see within range",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ectoplasmic Expulsion",
        activityMatch: "Cast",
        options: {
          description: "Each spell or effect giving you the Charmed or Frightened condition ends, as does any possession. For the duration, you have Advantage on saving throws against the expelled spells and effects.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Ectoplasmic Expulsion; description=A saving throw against an expelled spell or effect",
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
      },
    ];
  }

}
