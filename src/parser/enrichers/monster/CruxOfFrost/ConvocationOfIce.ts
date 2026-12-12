import DDBEnricherData from "../../data/DDBEnricherData";
import { regionPlacer, regionTrigger } from "../../data/RegionBuilders";
import { durationPatch } from "../../data/ActivityShapes";

const CHILL = "Frost Squall: Chill";

/**
 * DDB sets the two effects this feature grants as bold-only paragraphs under it, so they are
 * options of one feature, and the parser folds them into one save: Frigid Sheen's Dexterity DC
 * with Frost Squall's cold dice. The save is Frigid Sheen's alone. Frost Squall is an aura: for a
 * minute a non-Elemental creature starting its turn within 15 feet is slowed to 15 feet until
 * the end of that turn, and takes the cold damage the first time it then chooses to move, which
 * is the table's call, so the damage is offered with the slow rather than rolled for it.
 */
export default class ConvocationOfIce extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Frigid Sheen",
      removeDamageParts: true,
      activationCondition: "For 1 minute, as a Reaction when hit by an attacker within 30 feet: the attacker saves or the attack is reflected",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      regionPlacer("Frost Squall", {
        template: { type: "radius", size: "15" },
        activationType: "bonus",
        duration: durationPatch({ units: "minute", value: "1" }),
        consume: true,
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnStart"],
            activityName: CHILL,
            excludeSelf: true,
            excludeTypes: ["elemental"],
          }),
        ],
      }),
      regionTrigger(CHILL, {
        condition: "A non-Elemental creature starts its turn within 15 feet; roll the damage the first time it willingly moves before its next turn",
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["cold"] }),
        ],
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Frost Squall: Slowed",
        activityMatch: CHILL,
        // every mode it has is capped; a speed already below 15 feet is left alone
        changes: DDBEnricherData.ChangeHelper.speedCapChanges("15"),
        options: { transfer: false, expiry: "turnEnd", description: "Speed reduced to 15 feet until the end of its turn." },
      },
    ];
  }

  // the placer and its trigger sit beside the parsed save, not instead of it
  override get keepParsedActivities(): boolean {
    return true;
  }

}
