import _SimpleUtility from "./_SimpleUtility";
import { consumableStub, usedUpItemUses } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Firecracker Crystals (The Griffon's Saddlebag: Book One): a Magic action throws a crystal against a
 * solid surface within 20 feet, releasing a purely sensory effect that ends at the end of your turn
 * (Throw a Crystal, rolling its color on the 1d8 table). DDB's parse read a 20-foot area. The bag
 * holds 1d4 + 8 crystals, taken at their most (12) as its uses; the bag is gone with the last one.
 */
export default class FirecrackerCrystals extends _SimpleUtility {

  override get documentStub(): IDDBDocumentStub {
    return consumableStub();
  }

  get utilityName(): string {
    return "Throw a Crystal";
  }

  get utilityActivation(): { type: TActivationCost; condition: string } {
    return { type: "action", condition: "Throw a crystal against a solid surface: its magic, entirely sensory, ends at the end of your turn. On an 8 (black), roll again until you don't" };
  }

  override get utilityRange(): string | null {
    return "20";
  }

  override get activity(): IDDBActivityData {
    const activity = super.activity;
    return {
      ...activity,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: { ...activity.data, roll: activityRoll({ formula: "1d8", name: "Crystal Color" }) } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return usedUpItemUses(this, "12");
  }

}
