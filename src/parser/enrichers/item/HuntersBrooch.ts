import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, setItemCastUses } from "./_ItemActivities";

/**
 * Hunter's Brooch (Abomination Vaults): Sacred Flame (DC 13) at will, as a cantrip from an item is
 * (DDB's cast had a dawn use). Blessing a held weapon is a Magic action once per dawn, lasting 1 minute,
 * until the blessing activates or until you stop holding the weapon; the next Critical Hit with it
 * deals an extra 1d12 radiant, or 2d12 against Undead, not doubled. DDB's parse rolled both dice in
 * one damage activity spending the dawn use, so the blessing and the two damage rolls are split.
 */
export default class HuntersBrooch extends DDBEnricherData {

  static BLESSED = "Blessed Critical";

  override get activity(): IDDBActivityData {
    return {
      name: HuntersBrooch.BLESSED,
      activationType: "special",
      activationCondition: "The next time you score a Critical Hit with the blessed weapon (not doubled); the blessing then ends",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        uses: { spent: 0, max: "", recovery: [] },
        range: { value: null, units: "spec", special: "The creature you hit", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: { critical: { allow: false }, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, types: ["radiant"] })] },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Bless Weapon", {
        activationType: "action",
        condition: "Touch the brooch to a weapon you're holding: the blessing ends after 1 minute, when it activates, or when you are no longer holding the weapon",
        period: "dawn",
        duration: { value: "1", units: "minute" },
      }),
      itemProperty(`${HuntersBrooch.BLESSED} (Undead)`, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "The next time you score a Critical Hit with the blessed weapon against an Undead (not doubled); the blessing then ends",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 12, types: ["radiant"] })],
        range: { value: null, units: "spec", special: "The creature you hit" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data as { system?: { activities?: Record<string, I5eActivity> } }, { unlimited: ["Sacred Flame"] });
  }

}
