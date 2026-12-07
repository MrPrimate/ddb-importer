import DDBEnricherData from "../data/DDBEnricherData";
import { attunedChange, dropOwnUseCastFallbacks, finishOwnUseCasts, ownUseCastFallbacks, ownUseCasts, weaponDamageEnchantment } from "./_ItemActivities";

/**
 * Windswept Wyvernplate (The Griffon's Saddlebag: Book One's Half Plate): holding your breath at any
 * point negates the armor's Disadvantage on Dexterity (Stealth) checks, so the property is removed while
 * attuned (an attunement-conditioned self-enchantment).
 * Falling while wearing it, a Reaction casts feather fall on yourself only, at will. The homebrew Plate of
 * the same name gets no enricher (homebrew records are never enriched).
 */
export default class WindsweptWyvernplate extends DDBEnricherData {

  static CASTS = [{
    spell: "Feather Fall",
    atWill: true,
    activation: { type: "reaction" as TActivationCost, value: 1, condition: "You fall while wearing the armor: hold your breath to cast it on yourself only" },
    range: { value: "", units: "self" as TDistanceUnit },
    target: {
      affects: { count: "", type: "self", choice: false, special: "" },
      template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
    } as Omit<I5eActivityTarget, "override">,
  }];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...ownUseCasts(this, WindsweptWyvernplate.CASTS),
      ...ownUseCastFallbacks(WindsweptWyvernplate.CASTS),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      weaponDamageEnchantment("Windswept Wyvernplate: Lightened", [
        attunedChange(DDBEnricherData.ChangeHelper.unsignedAddChange("-stealthDisadvantage", 20, "system.properties")),
      ], {
        description: "While you are attuned to the armor, holding your breath negates its Disadvantage on Dexterity (Stealth) checks.",
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, WindsweptWyvernplate.CASTS);
    dropOwnUseCastFallbacks(this, WindsweptWyvernplate.CASTS);
  }

}
