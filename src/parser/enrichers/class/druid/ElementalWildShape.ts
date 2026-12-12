import DDBEnricherData from "../../data/DDBEnricherData";
import { activityTransform, durationPatch, transformProfile, visibilityPatch } from "../../data/ActivityShapes";

/**
 * 2014 Circle of the Moon: spending two Wild Shape uses at once turns the druid into an air, earth,
 * fire or water elemental. One profile per elemental, pinned to the 2014 stat block's DDB id;
 * resolveTransformProfileUuids links each from the monster compendium on import, munching it first
 * if absent. The rest of the transformation follows Wild Shape (preset, duration).
 */
export default class ElementalWildShape extends DDBEnricherData {

  static ELEMENTALS: Record<string, number> = {
    "Air Elemental": 16774,
    "Earth Elemental": 16853,
    "Fire Elemental": 16861,
    "Water Elemental": 17051,
  };

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Elemental Wild Shape",
      noTemplate: true,
      targetType: "self",
      rangeSelf: true,
      // Combat Wild Shape (2nd level) already makes Wild Shape a bonus action for a Moon druid
      activationType: "bonus",
      addItemConsume: true,
      itemConsumeTargetName: "Wild Shape",
      itemConsumeValue: "2",
      data: {
        duration: durationPatch({
          value: `(floor(@classes.${this.classIdentifier("Druid")}.levels / 2))`,
          units: "hour",
        }),
        img: "systems/dnd5e/icons/svg/abilities/intelligence.svg",
        transform: activityTransform({ mode: "", preset: "wildshape" }),
        visibility: visibilityPatch({ identifier: this.classIdentifier("Druid") }),
        // "Name#ddbId" is read and cleaned by resolveTransformProfileUuids
        profiles: Object.entries(ElementalWildShape.ELEMENTALS).map(([name, ddbId]) => transformProfile({
          cr: "",
          minLevel: 10,
          maxLevel: null,
          movement: [],
          name: `${name}#${ddbId}`,
          sizes: [],
          types: [],
        })),
      },
    };
  }

}
