import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Belashyrra's Beholder Crown: darkvision 120 feet (seeing normally in magical darkness has no
 * dnd5e sense of its own) and 10 charges, 1d6 + 3 back at dawn (DDB's uses), for ten spells at DC
 * 16 that DDB ships as item spells with their charge costs. The parsed utility spent a charge for
 * nothing and is dropped; each spell's own action is the crown's action.
 */
export default class BelashyrrasBeholderCrown extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange(120, 10, "system.attributes.senses.ranges.darkvision"),
        ],
      },
    ];
  }

}
