import DDBEnricherData from "../data/DDBEnricherData";

/**
 * "You teleport up to five feet": the spell's range is Self, so the teleport's 5 ft comes from an
 * overridden activity range, which dnd5e's teleport activity reads as its distance.
 */
export default class OrienStep extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        range: {
          override: true,
          value: "5",
          units: "ft",
          special: "",
        },
        target: {
          override: true,
          prompt: false,
          affects: {
            count: "1",
            type: "self",
          },
          template: {},
        },
      },
    };
  }

}
