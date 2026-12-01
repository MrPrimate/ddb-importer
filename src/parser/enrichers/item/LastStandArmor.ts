import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Last Stand Armor (Explorer's Guide to Wildemount), one record per armor: +1 AC (DDB's). If the
 * wearer dies in it, the armor is destroyed and each celestial, fey and fiend within 30 feet makes a
 * DC 15 Charisma save or is banished to its home plane. The parser's save had no trigger or area.
 */
export default class LastStandArmor extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Last Stand",
      activationType: "special",
      activationCondition: "If you die while wearing the armor: it is destroyed",
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          prompt: false,
          affects: { count: "", type: "creature", choice: false, special: "Each celestial, fey, and fiend within 30 feet, unless already on its home plane" },
          template: { count: "1", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
        },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

}
