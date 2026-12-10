import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

export default class WandOfFireballs extends DDBEnricherData {
  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      addItemConsume: true,
      data: {
        save: {
          ability: ["dex"],
          dc: {
            calculation: "",
            formula: "15",
          },
        },
        damage: {
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 8,
              denomination: 6,
              type: "fire",
              scalingMode: "whole",
              scalingNumber: 1,
            }),
          ],
        },
        consumption: {
          scaling: {
            allowed: true,
            max: "@item.uses.max - @item.uses.spent",
          },
        },
        range: rangePatch({ units: "ft", value: "150" }),
        target: {
          affects: {
            count: "",
            type: "",
          },
          template: {
            contiguous: false,
            type: "sphere",
            size: "20",
            units: "ft",
          },
        },
      },
    };
  }

  // the item's Fireball cast replaces this activity when the spell is in the spells compendium
  override async cleanup(): Promise<void> {
    this.removeActivitiesCopiedByCast([{ spell: "Fireball", matches: (activity) => activity.type === "save" }]);
  }
}
