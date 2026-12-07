import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges } from "./_ItemActivities";

/**
 * Flight of the Couatls, on every Couatl Herald's item (The Griffon's Saddlebag: Book One): a Fly Speed
 * of 30 feet, or 30 more, while attuned to three such items. DDB grants the speed on each item
 * unconditionally; this disabled transfer effect replaces it, to enable on one of the three.
 */
export function couatlFlight(): IDDBEffectHint {
  return {
    name: "Flight of the Couatls",
    changes: [DDBEnricherData.ChangeHelper.addChange("30", 20, "system.attributes.movement.speeds.fly")],
    options: {
      transfer: true,
      disabled: true,
      durationSeconds: null,
      expiry: null,
      description: "While you are attuned to three items with this property, you have a Fly Speed of 30 feet; if you already have one, it increases by 30 feet instead. Enable this effect on one of them.",
    },
  };
}

/**
 * Drops DDB's unconditional Fly Speed from the item's own effect, and the effect itself when that
 * leaves it with no changes or statuses. Run from an `override.func`.
 */
export function dropCouatlAutoFlight(data: { name?: string; effects?: I5eEffectData[] }): void {
  dropAutoChanges(data, ["system.attributes.movement.speeds.fly"]);
  if (!data.effects) return;
  data.effects = data.effects.filter((effect) => effect.name !== data.name
    || (foundry.utils.getProperty(effect, "system.changes") as unknown[] | undefined)?.length
    || (effect.statuses as unknown[] | undefined)?.length);
}
