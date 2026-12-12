import DDBEnricherData from "../../data/DDBEnricherData";
import { activityTransform, durationPatch, transformProfile, visibilityPatch } from "../../data/ActivityShapes";

export default class WildShape extends DDBEnricherData {

  /**
   * The CR cap for a Wild Shape profile: the floor, raised to a third of the druid level for
   * Circle of the Moon. dnd5e 6.1 migrates Moon's `moon` identifier to `circle-moon` on actors
   * imported earlier, so the formula names both (a missing one resolves to 0).
   */
  moonCR(floor: string): string {
    const levels = this.subclassIdentifiers("Circle of the Moon").map((id) => `@subclasses.${id}.levels / 3`);
    return `max(${floor}, ${levels.join(", ")})`;
  }
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        duration: durationPatch({
          value: `(floor(@classes.${this.classIdentifier("Druid")}.levels / 2))`,
          units: "hour",
        }),
        img: "systems/dnd5e/icons/svg/abilities/intelligence.svg",
        transform: activityTransform({ preset: "wildshape" }),
        visibility: visibilityPatch({ identifier: this.classIdentifier("Druid") }),
        profiles: [
          transformProfile({
            cr: this.moonCR("1/4"),
            minLevel: 2,
            maxLevel: 3,
            movement: ["fly"],
            name: "Wildshape",
            sizes: [],
            types: ["beast"],
          }),
          transformProfile({
            cr: this.moonCR("1/2"),
            minLevel: 4,
            maxLevel: 7,
            movement: ["fly"],
            name: "Wildshape",
            sizes: [],
            types: ["beast"],
          }),
          transformProfile({
            cr: this.moonCR("1"),
            minLevel: 8,
            maxLevel: null,
            movement: [],
            name: "Wildshape",
            sizes: [],
            types: ["beast"],
          }),
        ],
      },
    };
  }

  override get override(): IDDBOverrideData {
    const uses = this._getUsesWithSpent({
      type: "class",
      name: "Wild Shape",
      max: `@scale.${this.classIdentifier("Druid")}.wild-shape-uses`,
      period: this.is2014 ? "sr" : "lr",
    });

    if (this.is2024) {
      uses.recovery ??= [];
      uses.recovery.push({
        period: "sr",
        type: "formula",
        formula: "1",
      });
    }

    return {
      uses,
    };
  }
}
