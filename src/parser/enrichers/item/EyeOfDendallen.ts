import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, activitySave, damagePatch, limitedUses, permanentDuration, summonBonuses } from "../data/ActivityShapes";

/**
 * Eye of Dendallen (The Griffon's Saddlebag: Book One): attuning forces a DC 20 Wisdom save (Attunement
 * Curse): on a failure, or staying attuned, you tear out an eye for 4d10 Necrotic damage and the eye
 * takes its place. You then have Darkvision 60 feet, or 30 more feet (DDB's effect, ordered to give
 * both). Once per dusk a Bonus Action sees through magical Darkness for 1 minute (See Through
 * Darkness). As a Magic action the eye crawls out as a familiar (Dendallen Familiar: the SRD summon
 * table's spider, Undead with 5 Hit Points). See invisibility at will is DDB's cast.
 */
export default class EyeOfDendallen extends SRDSummonItem {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Attunement Curse",
      activationType: "special",
      activationCondition: "You attune to the eye: on a success you can end the attunement before the curse takes you. On a failure, or if you stay attuned, you are cursed until targeted by remove curse, tearing out an eye (no damage if one is already missing)",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      // made as the creature attunes, so usable before the item is attuned
      requireMagic: false,
      data: {
        uses: limitedUses({ max: "" }),
        save: activitySave({ ability: ["wis"], dc: "20" }),
        damage: damagePatch({ onSave: "none", parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, type: "necrotic" })] }),
        duration: permanentDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get summons(): IDDBSummonsData {
    const summons = super.summons;
    // a spider has 1 Hit Point; the eye has 5
    return { ...summons, bonuses: summonBonuses({ ...summons.bonuses, hp: "4" }) };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const familiar = (super.additionalActivities ?? []).map((summon) => {
      foundry.utils.setProperty(summon, "overrides.data.creatureTypes", ["undead"]);
      return summon;
    });
    return [
      itemFeature("See Through Darkness", {
        activationType: "bonus",
        condition: "Focus on looking through the eye: you see through magical Darkness as if it were nonmagical",
        period: "dusk",
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
      ...familiar,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Eye of Dendallen: Darkvision",
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Darkvision 60 feet, or 30 more feet if you already had it.",
      },
      // the upgrade before the add: 60 feet with none, 30 more with 30 feet or more (Darkvision
      // under 30 feet comes out at 60, not 30 more)
      changes: [
        helper.upgradeChange("30", 10, "system.attributes.senses.ranges.darkvision"),
        helper.addChange("30", 20, "system.attributes.senses.ranges.darkvision"),
      ],
    }];
  }

  // the item's dusk use (the eye's lockout after the familiar drops to 0 Hit Points) and See Through
  // Darkness's minute land on the familiar in the parse; it lasts until dismissed or at 0 Hit Points
  override async cleanup(): Promise<void> {
    await super.cleanup();
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "summon") continue;
      activity.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(activity, "consumption.targets", []);
      foundry.utils.setProperty(activity, "duration", {
        value: "", units: "spec", special: "Until it drops to 0 Hit Points or you dismiss it", override: true,
      });
    }
  }

  // DDB's only effect is the darkvision the effect above rebuilds
  override get clearAutoEffects(): boolean {
    return true;
  }

}
