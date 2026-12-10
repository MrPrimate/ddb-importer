import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Humblewood Tales Flamewoken, the Strengthen Flames action: the bonus action readies 2d10 extra
 * fire damage for one creature you next deal fire damage to before the end of your next turn.
 * The bonus action is a self enchantment lasting until the end of your next turn, whose rider is
 * the 2d10 damage with a single use, so the roll only appears once readied and is made when the
 * fire damage lands. Using the enchant activity again ends it early, so while it is applied it is
 * renamed for that and spends nothing.
 */
export default class StrengthenFlames extends DDBEnricherData {

  // the key on the DDB action document; copying onto Flamewoken re-keys it (strFlamesDmgRNe0) and
  // remaps the rider to match
  static DAMAGE_ID = "strFlamesDmgRdr0";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "damageStrFlafNe0",
      name: "Strengthen Flames",
      activationType: "bonus",
      addItemConsume: true,
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        enchant: { self: true },
        duration: durationPatch({ units: "round", value: "1", concentration: false, override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Strengthen Flames Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateDamage: true,
          generateTarget: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "When you next deal fire damage to a creature before the end of your next turn",
          },
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["fire"] })],
        },
        overrides: {
          id: StrengthenFlames.DAMAGE_ID,
          addActivityConsume: true,
          targetType: "creature",
          targetCount: 1,
          data: {
            uses: { max: "1", spent: 0, recovery: [] },
            duration: durationPatch({ units: "inst", override: true }),
            range: { value: null, units: "spec", special: "One creature you deal fire damage to", override: true },
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Strengthen Flames",
        activityMatch: "Strengthen Flames",
        options: {
          transfer: false,
          // one round, ending at the end of your next turn rather than the start of it
          durationSeconds: 6,
          expiry: "turnEnd",
          description: "The next creature you deal fire damage to before the end of your next turn takes an extra 2d10 fire damage.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("End Strengthen Flames", 20, "activities[enchant].name"),
          DDBEnricherData.ChangeHelper.overrideChange("[]", 20, "activities[enchant].consumption.targets"),
        ],
        data: {
          flags: {
            ddbimporter: {
              activityRiders: [StrengthenFlames.DAMAGE_ID],
            },
          },
        },
      },
    ];
  }

}
