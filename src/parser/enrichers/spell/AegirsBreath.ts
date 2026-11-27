import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A ranged spell attack for 1d10 Cold, 1d12 against a target at least partly submerged in water,
 * the second cast. The cantrip makes more attacks at character levels 5, 11 and 17 rather than
 * rolling more dice, so neither scales.
 */
export default class AegirsBreath extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Cast (Submerged Target)",
          removeDamageParts: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, type: "cold", scalingMode: "none", scalingNumber: null }),
          ],
          data: { sort: 2 },
        },
      },
    ];
  }

}
