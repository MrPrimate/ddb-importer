import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityRoll, damagePatch, instantDuration, permanentDuration } from "../data/ActivityShapes";

/**
 * Vain Virtuoso's Violin (The Griffon's Saddlebag: Book Two), a bard's instrument. When you give
 * another creature a Bardic Inspiration die using it, you gain one yourself, a d4 (Virtuoso's
 * Inspiration, rolling it). Its curse: when a creature you can see (you included) fails a roll after
 * adding your Bardic Inspiration die, you take psychic damage equal to the number rolled on that die
 * (Curse: Lost Faith, the number entered as a situational bonus), ignoring resistance and immunity.
 * The curse follows attunement, not whether the violin is equipped, which would suppress the item's
 * own effects: the dnd5e 6.1 ignore rules, scoped to the violin's damage, ride on an applied curse
 * effect (Curse of Doubt, used on attunement), as the Half Plate of the Blind Martyr's.
 */
export default class VainVirtuososViolin extends DDBEnricherData {

  static LOST_FAITH = "Curse: Lost Faith";

  static CURSE = "Curse of Doubt";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(VainVirtuososViolin.CURSE, {
        condition: "When you attune to the violin, its curse extends to you",
        duration: permanentDuration(),
        effects: true,
      }),
      itemFeature("Virtuoso's Inspiration", {
        condition: "When you give another creature a Bardic Inspiration die using the violin: you gain one yourself, a d4",
        roll: activityRoll({ formula: "1d4", name: "Bardic Inspiration (d4)" }),
      }),
      itemProperty(VainVirtuososViolin.LOST_FAITH, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        selfTarget: true,
        condition: "A creature you can see (including you) fails an ability check, attack roll or saving throw after adding your Bardic Inspiration die: enter the number rolled on the die as a situational bonus",
        damageParts: [DDBEnricherData.basicDamagePart({ bonus: "0", types: ["psychic"] })],
        noeffect: true,
        data: {
          duration: instantDuration(),
          damage: damagePatch({ critical: false }),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const rules = DDBEnricherData.ignoreDamageReductionEffect(VainVirtuososViolin.CURSE, "psychic", {
      immunity: true,
      conditions: [this.selfIdentifierFilter],
    });
    return [
      {
        name: VainVirtuososViolin.CURSE,
        activityMatch: VainVirtuososViolin.CURSE,
        changes: rules.flatMap((effect) => effect.changes ?? []),
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: `Cursed by the Vain Virtuoso's Violin: when a creature you can see (including you) fails an ability check, attack roll or saving throw after adding your Bardic Inspiration die, you take psychic damage equal to the number rolled on the die (Curse: Lost Faith), ignoring resistance and immunity${DDBEnricherData.hasDamageRules ? "" : " (apply it by hand)"}.`,
        },
      },
    ];
  }

}
