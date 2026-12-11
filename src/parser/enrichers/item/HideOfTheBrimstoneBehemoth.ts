import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemProperty, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { activityTemplate, instantDuration, limitedUses, selfRange } from "../data/ActivityShapes";

/**
 * Hide of the Brimstone Behemoth (The Crooked Moon Part One), a relic cloak. DDB's records carry its
 * AC and Constitution save bonus, the Fire Resistance (Immunity on the Legendary record) and the
 * burrow speed.
 *
 * - Deep-Dweller (all): once a turn on emerging from burrowing, a 10 foot emanation Dexterity save
 *   at DC 16 + the bonus for 2d8 Fire, half on a success.
 * - Infernal Roar (all): DDB's Fear cast at the same DC, three times a dusk.
 * - Hellfire Maw (Very Rare+): a 30 foot cone, the same save for 4d6 Fire and 4d6 Necrotic, half on
 *   a success, once per dusk; a failed creature can't regain Hit Points for a minute.
 * - Pernicious Fire Immunity (Legendary) is described.
 */
export default class HideOfTheBrimstoneBehemoth extends CrookedMoonRelic {

  static MAW = "Hellfire Maw";

  get relicKey(): string {
    return "ddbHideOfTheBrimstoneBehemoth";
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const save = { ability: ["dex"], dc: `${this.dc}` };
    const activities: IDDBAdditionalActivity[] = [
      itemProperty("Deep-Dweller", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save,
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["fire"] })],
        onSave: "half",
        condition: "Once during your turn, when you emerge from burrowing",
        template: activityTemplate({ type: "radius", size: "10" }),
        range: selfRange(),
        noeffect: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
    if (this.veryRare) {
      activities.push(itemProperty(HideOfTheBrimstoneBehemoth.MAW, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save,
        activationType: "action",
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["fire"] }),
          DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["necrotic"] }),
        ],
        onSave: "half",
        template: activityTemplate({ type: "cone", size: "30" }),
        range: selfRange(),
        uses: limitedUses({ max: "1", period: "dusk" }),
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const effects: IDDBEffectHint[] = [];
    // DDB's root record carries no modifiers, so Deep-Dweller's Rare properties are added here
    if (this.isRoot) {
      effects.push({
        name: "Deep-Dweller: Fire Resistance and Burrow",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Resistance to Fire damage and a Burrow Speed equal to your Speed." },
        changes: [
          helper.damageResistanceChange("fire"),
          helper.upgradeChange("@attributes.movement.speeds.walk", 5, "system.attributes.movement.speeds.burrow"),
        ],
      });
    }
    if (!this.veryRare) return effects;
    return [
      ...effects,
      {
        name: "Hellfire Maw: No Healing",
        activityMatch: HideOfTheBrimstoneBehemoth.MAW,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Can't regain Hit Points for 1 minute.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { ...this.rootOverride, retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: ["Fear"], period: "dusk", max: "3" });
    setItemCastDetails(this.data, { Fear: { dc: this.dc } });
  }

}
