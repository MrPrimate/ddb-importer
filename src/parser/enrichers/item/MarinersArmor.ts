import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Mariner's Armor, every armor record: a swim speed equal to walking speed while worn (DDB's
 * modifier). The 2024 printing adds the 1d4 recovery when starting a turn underwater at 0 hit
 * points, once per dawn: the item's use the parser reads from the variants' text, or the activity's
 * own use on the root, which reads none (the official item's shape). The 2014 armor instead lifts you
 * 60 feet toward the surface, which is text. A record that is not DDB's Mariner's armor (a
 * character's item renamed "Mariner's ...") is left as parsed.
 */
export default class MarinersArmor extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const ddbName = String(foundry.utils.getProperty(this.ddbParser, "ddbName") ?? "");
    const isArmor = foundry.utils.getProperty(this.ddbParser, "ddbDefinition.filterType") === "Armor";
    if (this.is2014 || !isArmor || !ddbName.startsWith("Mariner's")) return [];
    const itemUses = Boolean(foundry.utils.getProperty(this.data, "system.uses.max"));
    return [
      {
        init: {
          name: "Underwater Recovery",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateHealing: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          activationOverride: { type: "special", value: null, condition: "You start your turn underwater with 0 Hit Points" },
          healingPart: DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["healing"] }),
          targetOverride: { affects: { count: "", type: "self", choice: false, special: "" } },
        },
        overrides: {
          rangeSelf: true,
          addItemConsume: itemUses,
          itemConsumeValue: "1",
          addActivityConsume: !itemUses,
          data: {
            duration: instantDuration(),
            ...(itemUses ? {} : { uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] } }),
          },
        },
      },
    ];
  }

}
