import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemCast, itemCastSpellName, itemFeature, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Ephixis, Bow of Nylea (Mythic Odysseys of Theros): a +3 shortbow (DDB's modifier) that scores a
 * critical hit on a 19 or 20 and suffers no Disadvantage at long range (with AC5e). Its four
 * seasonal arrows are each fired as an action at up to 320 feet and return at the next dusk:
 * Spring (an attack that deals no damage and grants a beast or plant the awaken spell's benefits
 * for 8 hours), Summer (a Nyxborn lynx, the tiger stat block, for an hour, placed by hand),
 * Autumn (wall of thorns) and Winter (ice storm), the spells at save DC 18. A live munch ships
 * awaken, wall of thorns and ice storm spending pooled item uses (the capture has none): the two
 * spells take the arrows' dusk uses, and DDB's awaken cast goes, as the stock spell would offer its
 * full benefits on its own; the Spring Arrow's hit applies the 8 hours of them instead. The arrow
 * attacks default to no ammunition, as the seasonal arrows are not inventory items. The attacks
 * lose the 8 hours the parser read from the spring arrow.
 */
export default class EphixisBowOfNylea extends DDBEnricherData {

  static WALL = "Wall of Thorns";

  static STORM = "Ice Storm";

  static AWAKEN = "Awaken";

  static SPRING = "Spring Arrow";

  override get activity(): IDDBActivityData {
    return { data: { duration: activityDuration({ units: "", value: null }) } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const activities: IDDBAdditionalActivity[] = [
      {
        init: { name: EphixisBowOfNylea.SPRING, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: EphixisBowOfNylea.springId() },
        build: {
          generateAttack: true,
          generateDamage: false,
          generateActivation: true,
          generateConsumption: false,
          generateRange: true,
          includeBaseDamage: false,
          activationOverride: {
            type: "action",
            value: 1,
            condition: "A beast or plant creature you can see; on a hit it takes no damage and gains the benefits of the awaken spell for 8 hours",
          },
          rangeOverride: { override: true, value: "320", units: "ft", special: "" },
        },
        overrides: {
          addActivityConsume: true,
          data: {
            attack: { type: { value: "ranged", classification: "weapon" } },
            damage: { includeBase: false, parts: [] },
            duration: activityDuration({ units: "hour", value: "8" }),
            uses: { spent: 0, max: "1", recovery: [{ period: "dusk", type: "recoverAll", formula: "" }] },
          },
        },
      },
      itemFeature("Summer Arrow", {
        activationType: "action",
        period: "dusk",
        condition: "Fire at an unoccupied space on the ground: a Nyxborn lynx (tiger stat block) appears there, obeys your verbal commands and acts immediately after you",
        range: { value: "320", units: "ft" },
        duration: { value: "1", units: "hour" },
      }),
    ];
    if (!shipped.includes(EphixisBowOfNylea.WALL)) {
      activities.push(itemCast(EphixisBowOfNylea.WALL, { dc: 18, perPeriod: "dusk" }));
    }
    if (!shipped.includes(EphixisBowOfNylea.STORM)) {
      activities.push(itemCast(EphixisBowOfNylea.STORM, { dc: 18, perPeriod: "dusk" }));
    }
    return activities;
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    const arrow = (season: string) => ({
      activation: { type: "action" as const, value: 1, condition: `Fire the ${season} arrow at a space you can see, no attack roll required` },
      range: { value: "320", units: "ft" as TDistanceUnit },
    });
    setItemCastUses(data, { limited: [EphixisBowOfNylea.WALL, EphixisBowOfNylea.STORM], period: "dusk" });
    setItemCastDetails(data, {
      [EphixisBowOfNylea.WALL]: { ...arrow("autumn"), dc: 18 },
      [EphixisBowOfNylea.STORM]: { ...arrow("winter"), dc: 18 },
    });
    const activities = data.system?.activities ?? {};
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type === "cast" && itemCastSpellName(activity) === EphixisBowOfNylea.AWAKEN) {
        delete activities[id];
      } else if (activity.type === "attack") {
        // dnd5e 6 reads the critical threshold from each attack activity, not the weapon
        foundry.utils.setProperty(activity, "attack.critical.threshold", 19);
      }
    }
    // dnd5e picks the attack's ammunition from the last choice made for that activity
    foundry.utils.setProperty(this.data, `flags.dnd5e.last.${EphixisBowOfNylea.springId()}.ammunition`, "");
  }

  static springId(): string {
    return utils.namedIDStub(EphixisBowOfNylea.SPRING, { prefix: "ddbItem" });
  }

  // each arrow has its own use, and DDB's shipped casts arrive spending pooled item uses
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ephixis: Awakened",
        activityMatch: EphixisBowOfNylea.SPRING,
        changes: [helper.overrideChange("10", 20, "system.abilities.int.value")],
        options: {
          transfer: false,
          durationSeconds: 28800,
          description: "The benefits of the awaken spell for 8 hours: Intelligence 10 and the ability to speak one language the archer knows.",
        },
      },
      {
        name: "Ephixis: Bow of the Wild",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`noLongDisadvantage; ${helper.ac5eSelfItemCondition()}`, 20, "flags.automated-conditions-5e.range"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Attacking at the bow's long range doesn't impose Disadvantage.",
        },
      },
    ];
  }

}
