import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Lyre of Building (Tasha's Cauldron of Everything), as the official copy: mending at will, and
 * fabricate, move earth, passwall and summon construct once each per dawn; as a reaction, an object
 * or structure within 300 feet that takes damage becomes immune to that damage type until the start
 * of your next turn. The parser read the 300 feet as an area around you.
 */
export default class LyreOfBuilding extends DDBEnricherData {

  static DAILY_SPELLS = ["Fabricate", "Move Earth", "Passwall", "Summon Construct"];

  override get activity(): IDDBActivityData {
    return {
      name: "Protect Structure",
      activationType: "reaction",
      activationCondition: "When an object or a structure you can see takes damage: it is immune to that damage and further damage of the same type until the start of your next turn",
      noConsumeTargets: true,
      targetType: "object",
      noTemplate: true,
      data: {
        range: { value: "300", units: "ft", special: "", override: true },
        duration: { value: "1", units: "round", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...(shipped.includes("Mending") ? [] : [itemCast("Mending")]),
      ...LyreOfBuilding.DAILY_SPELLS
        .filter((spell) => !shipped.includes(spell))
        .map((spell) => itemCast(spell, { perPeriod: "dawn" })),
    ];
  }

  /**
   * DDB can ship the spells with item charges the lyre does not have; each is its own daily use.
   * Every spell is cast as an action (mending and fabricate take longer on their own).
   */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: LyreOfBuilding.DAILY_SPELLS, unlimited: ["Mending"] });
    setItemCastDetails(this.data, Object.fromEntries(["Mending", ...LyreOfBuilding.DAILY_SPELLS]
      .map((spell) => [spell, { activation: { type: "action", value: 1, condition: "" } }])));
  }

}
