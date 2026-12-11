import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { feetRange, instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Ring of Winter's Kiss (Book of Ebon Tides): when you take cold damage, on your next turn you can make
 * an attack with a +7 bonus against a creature within 30 feet, dealing it the cold damage you took
 * (entered as a situational bonus on the 0 base).
 */
export default class RingOfWintersKiss extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Winter's Kiss", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        // the factory's attunement gate skips attacks; this one exists only through the ring
        requireMagic: true,
        data: {
          attack: { ability: "none", bonus: "7", flat: true, type: { value: "ranged", classification: "spell" } },
          damage: {
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["cold"] })],
          },
          duration: instantDuration(),
        },
      }, {
        activationOverride: { type: "special", value: null, condition: "On your turn after you took cold damage: the target takes the same cold damage (add it as a situational bonus)" },
        rangeOverride: feetRange("30"),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: {},
          override: true,
        }) as IDDBActivityBuild["targetOverride"],
      }),
    ];
  }

}
