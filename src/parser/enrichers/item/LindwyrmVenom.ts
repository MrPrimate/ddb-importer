import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { damagePatch, touchRange } from "../data/ActivityShapes";

/**
 * Lindwyrm Venom (Lairs of Etharis, Grim Hollow Campaign Guide): DDB's DC 18 Constitution save and
 * 8d8 Poison damage (none on a success) stay, an action at touch. The Poisoned condition for 1 minute
 * also gives Disadvantage on Strength and Dexterity saving throws (Poisoned already covers the
 * checks), so one effect carries both.
 */
export default class LindwyrmVenom extends DDBEnricherData {

  /** The 2024 record is a wondrous item with no use, so the dose is one kept-spent use there. */
  get isWondrous(): boolean {
    return this.data.type !== "consumable";
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "action",
      targetType: "creature",
      targetCount: "1",
      ...(this.isWondrous ? { addItemConsume: true, itemConsumeValue: "1" } : {}),
      data: {
        range: touchRange(),
        // the parse leaves onSave blank, which dnd5e does not read as "none"
        damage: damagePatch({ onSave: "none" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return this.isWondrous ? itemUses(this, "1") : {};
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Poisoned (Lindwyrm Venom)",
      statuses: ["Poisoned"],
      changes: [
        helper.abilitySaveRollModeChange("str", -1),
        helper.abilitySaveRollModeChange("dex", -1),
      ],
      // a creature immune to Poisoned gets neither the condition nor the save Disadvantage; dnd5e checks
      // this before effects apply, so only immunity in the actor's own data counts
      data: {
        system: {
          conditions: helper.conditions({ o: "NOT", v: { k: "traits.ci.value", o: "has", v: "poisoned" } }),
        },
      },
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Poisoned for 1 minute, with Disadvantage on Strength and Dexterity saving throws.",
      },
    }];
  }

}
