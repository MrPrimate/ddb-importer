import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * The Reaper Spirit's scythe (Spirit of Death) always attacks with advantage. A passive effect on
 * the weapon gives its own attack rolls advantage through dnd5e's roll rules, scoped to this item so
 * the spirit's other rolls are untouched. Its only legal target, the creature it is haunting, stays
 * description text.
 */
export default class ReapingScythe extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Reaping Scythe: Advantage",
        options: {
          transfer: true,
          description: "Attacks with the Reaping Scythe have Advantage.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack", { conditions: this.selfIdentifierFilter }),
        ],
      },
    ];
  }

}
