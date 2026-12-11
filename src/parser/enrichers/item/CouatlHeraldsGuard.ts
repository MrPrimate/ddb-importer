import DDBEnricherData from "../data/DDBEnricherData";
import { couatlFlight, dropCouatlAutoFlight } from "./_CouatlFlight";
import { feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Couatl Herald's Guard (The Griffon's Saddlebag: Book One): a shield attuned by a good creature. When
 * a creature you can see within 10 feet takes damage, a reaction takes that damage yourself as force
 * damage, once per Short or Long Rest (Shield Ally, DDB's use). Flight of the Couatls: a disabled
 * effect to enable with three such items attuned.
 */
export default class CouatlHeraldsGuard extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Shield Ally",
      activationType: "reaction",
      activationCondition: "A creature you can see within 10 feet of you takes damage: you take that damage instead, as Force damage",
      overrideActivation: true,
      noTemplate: true,
      data: {
        range: feetRange("10"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [couatlFlight()];
  }

  override get override(): IDDBOverrideData {
    return { func: ({ enricher }) => dropCouatlAutoFlight(enricher.data) };
  }

}
