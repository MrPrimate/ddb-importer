import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Ioun Stone of Vitality (Infernal Machine Rebuild): +1 to death saving throws while it orbits your
 * head. DDB's modifier is a 0 saving throw bonus restricted to "+1 to Death Saving Throws", which
 * the parser emits nothing for. The orbit utility the parser builds is kept.
 */
export default class IounStoneOfVitality extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Vitality",
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.attributes.death.roll.bonus"),
        ],
        options: {
          transfer: true,
        },
      },
    ];
  }

}
