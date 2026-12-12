import DDBEnricherData from "../../data/DDBEnricherData";

/** "piercing damage or slashing damage (the far darrig's choice)": the glaive's base damage offers both. */
export default class AntlerGlaive extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return { data: { "system.damage.base.types": ["piercing", "slashing"] } };
  }

}
