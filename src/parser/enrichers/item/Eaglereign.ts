import SRDSummonItem from "./SRDSummonItem";
import { dropCastFallbacks, ownUseCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Eaglereign (The Griffon's Saddlebag: Book One): an hour focusing on the glove summons a giant eagle
 * (the SRD summon table's row: 30 feet, 12 hours, once per 2 days). Once per dawn it casts find
 * familiar as a Magic action (DDB's cast), the familiar an eagle.
 */
export default class Eaglereign extends SRDSummonItem {

  static FAMILIAR_CONDITION = "Wearing the glove: the familiar takes the form of an eagle and disappears if you are no longer attuned to the glove";

  // the parsed activity carries the familiar's dawn use; the eagle spends the item's 2-day uses
  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    if (!activity) return null;
    return {
      ...activity,
      noConsumeTargets: true,
      data: { ...activity.data, uses: { spent: 0, max: "", recovery: [] } } as Partial<I5eActivity>,
    };
  }

  // fallbacks for DDB's casts, dropped in cleanup when the spell links
  get castFallbackActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks([{ spell: "Find Familiar", activation: { type: "action", value: 1, condition: Eaglereign.FAMILIAR_CONDITION } }]);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [...(super.additionalActivities ?? []), ...this.castFallbackActivities];
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    // the per-spell pass moves the familiar's dawn use onto every non-cast activity after the
    // overrides ran, so the eagle is given back its spend of the item's 2-day uses here
    const summon = Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})
      .find((activity) => activity.type === "summon");
    if (summon) {
      summon.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(summon, "consumption.targets", [
        { type: "itemUses", target: "", value: "@item.uses.max", scaling: { mode: "", formula: "" } },
      ]);
    }
    setItemCastDetails(this.data, {
      "Find Familiar": { activation: { type: "action", value: 1, condition: Eaglereign.FAMILIAR_CONDITION } },
    });
    dropCastFallbacks(this, ["Find Familiar"]);
  }

}
