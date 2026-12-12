import DDBEnricherData from "../data/DDBEnricherData";
import { couatlFlight, dropCouatlAutoFlight } from "./_CouatlFlight";
import { damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Couatl Herald's Scales (The Griffon's Saddlebag: Book One): +1 scale mail (DDB's bonus) attuned by a
 * good creature, without Disadvantage on Dexterity (Stealth) checks. Tooth and Scale: when a creature
 * within 10 feet damages you, a reaction calls a spectral couatl down on it: DC 15 Dexterity, 4d10
 * radiant, half on a success, once per dawn (DDB's use). Flight of the Couatls: a disabled effect to
 * enable with three such items attuned.
 */
export default class CouatlHeraldsScales extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Tooth and Scale",
      activationType: "reaction",
      activationCondition: "You take damage from a creature within 10 feet of you",
      overrideActivation: true,
      noTemplate: true,
      data: {
        range: feetRange("10"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The creature that damaged you",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
        damage: damagePatch({ onSave: "half" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [couatlFlight()];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        dropCouatlAutoFlight(enricher.data);
        const system = enricher.data.system as { properties?: string[] };
        system.properties = (system.properties ?? []).filter((property) => property !== "stealthDisadvantage");
      },
    };
  }

}
