import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { itemActivityId, itemProperty, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Necronomicon Ex Corvis (Humblewood Campaign Setting): a week's study gives +2 Intelligence and
 * -1 Wisdom (DDB's modifiers). A minute's ritual once a week summons 1d4 + 2 loyal shadows (the SRD
 * summon table's entry, which this extends), on the item's single use (DDB's live record carries it;
 * the curse save does not spend it), which has no automatic recovery and is restored by hand. Scribing a spell in your own blood
 * costs a point of damage and a level of exhaustion, spent as a negative attribute use. Copying a spell calls for the Corvum's Curse
 * save, DC 16 Wisdom, cursed for 2d4 days on a failure.
 */
export default class NecronomiconExCorvis extends SRDSummonItem {

  static SCRIBE = "Scribe in Blood";

  // the spell table lists spells to copy into a spellbook, none cast from the tome
  override get noDescriptionSpells(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Corvum's Curse",
      primaryOnly: true,
      activationType: "special",
      activationCondition: "After copying at least one spell from this tome into your spellbook; the GM decides the curse",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        duration: { value: "", units: "spec", special: "2d4 days, reset each time you copy a spell from the book; remove curse at 5th level or higher ends it", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...(super.additionalActivities ?? []).map((summon): IDDBAdditionalActivity => ({
        ...summon,
        // the id the utility it replaces had, so world copies keep it
        init: summon.init ? { ...summon.init, id: itemActivityId(summon.init.name) } : undefined,
        overrides: { ...summon.overrides, noConsumeTargets: false, addItemConsume: true, itemConsumeValue: "1" },
      })),
      itemProperty(NecronomiconExCorvis.SCRIBE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        selfTarget: true,
        condition: "Instead of paying gold to copy a spell from the book into your spellbook; also gives you one level of exhaustion",
        damageParts: [DDBEnricherData.basicDamagePart({ bonus: "1" })],
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const scribe = Object.values(activities).find((activity) => activity.name === NecronomiconExCorvis.SCRIBE);
    // dnd5e raises exhaustion through a negative attribute spend
    if (scribe) {
      foundry.utils.setProperty(scribe, "consumption.targets", [
        { type: "attribute", target: "attributes.exhaustion", value: "-1", scaling: { mode: "", formula: "" } },
      ]);
    }
    // a 2d4-day duration cannot be rolled onto the effect, so the GM sets its expiry from this
    for (const effect of this.data.effects ?? []) {
      if (!effect.statuses?.includes("cursed")) continue;
      effect.description = "Cursed (as bestow curse, the curse chosen by the GM) for 2d4 days; the duration resets each time you copy a spell from the book. Only remove curse cast with a 5th-level or higher spell slot ends it early.";
    }
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
