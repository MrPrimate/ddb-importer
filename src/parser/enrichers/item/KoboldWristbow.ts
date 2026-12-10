import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Kobold Wristbow (Heliana's Guide to Monster Hunting: Part 2): a hand-crossbow-like weapon that needs
 * no free hand to hold or fire. Quickshot is the same shot as a bonus action on a mental command,
 * hidden until attuned. It holds one loaded bolt, the item's single use, which both shots spend;
 * reloading it takes an action or a bonus action with a free hand, attuned or not.
 */
export default class KoboldWristbow extends DDBEnricherData {

  static RELOAD_CONDITION = "With a free hand: load the wristbow before it fires again";

  override get activity(): IDDBActivityData {
    return { addItemConsume: true, primaryOnly: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const reload = (name: string, activationType: TActivationCost) => itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      activationType,
      activationCondition: KoboldWristbow.RELOAD_CONDITION,
      addItemConsume: true,
      itemConsumeValue: "-@item.uses.spent",
      data: {
        duration: instantDuration(),
        // loading needs a free hand, not the attunement the default visibility would require
        visibility: { requireMagic: false },
      } as Partial<I5eActivity>,
    });
    return [
      {
        duplicate: true,
        overrides: {
          id: "kobWristQuick001",
          name: "Quickshot",
          activationType: "bonus",
          activationCondition: "A mental command releases the loaded wristbow",
          overrideActivation: true,
          addItemConsume: true,
          // the mental command is the attuned property; the plain shot is not
          data: { visibility: { requireMagic: true } } as Partial<I5eActivity>,
        },
      },
      reload("Reload (Action)", "action"),
      reload("Reload (Bonus Action)", "bonus"),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
