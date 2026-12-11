import DDBEnricherData from "../data/DDBEnricherData";
import { hasItemSource, itemUses } from "./_ItemActivities";
import { specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Memento Mori (Valda's Spire of Secrets: Player Pack): a sealed letter. Once a creature reads it, it
 * has Advantage on Death Saving Throws and dies only at five failures (by hand), until it dies and is
 * restored to life; the benefit is applied from the reading, not carried by the letter. Another book
 * prints an unrelated Memento Mori, which keeps its own parse.
 */
export default class MementoMori extends DDBEnricherData {

  get isValda(): boolean {
    return hasItemSource(this, 164);
  }

  override get type(): IDDBActivityType | null {
    return this.isValda ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  // the benefit is the reader's, not the letter's
  override get clearAutoEffects(): boolean {
    return this.isValda;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isValda) return null;
    return {
      name: "Read the Letter",
      activationType: "special",
      activationCondition: "Open and read the letter, which then becomes an ordinary letter. When the death it describes arrives, the reader dies without Death Saving Throws on dropping to 0 Hit Points",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      rangeSelf: true,
      targetType: "self",
      data: {
        duration: specialDuration("Until the reader dies and is restored to life"),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  // one reading; the spent letter is kept, as the applied effect's origin
  override get override(): IDDBOverrideData | null {
    return this.isValda ? itemUses(this, "1") : null;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isValda) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Memento Mori",
        changes: [helper.rollModeChange("system.attributes.death.roll.mode", helper.ADVANTAGE)],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on Death Saving Throws, and you die only after five Death Saving Throw failures instead of three (by hand). At the moment of death the letter describes, you die without Death Saving Throws if reduced to 0 Hit Points.",
        },
      },
    ];
  }

}
