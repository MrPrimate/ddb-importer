import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Circlet of the Sharpened Mind (The Griffon's Saddlebag: Book Two): a special Attack action
 * summons one spectral sword per gemstone in the circlet (2 when found, up to 4) and makes one
 * melee spell attack with each against a target within 10 feet, with Intelligence, for 1d8 +
 * Intelligence force; while the swords stay (shedding bright light 10 feet and dim 10 more) the
 * special Attack can be taken once each turn, and weapon attacks of your Attack action can replace
 * sword attacks. A reaction makes one sword attack instead of an opportunity attack.
 */
export default class CircletOfTheSharpenedMind extends DDBEnricherData {

  static SUMMON = "Summon the Swords";

  static swordAttack(name: string, activationType: TActivationCost, condition: string): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      noeffect: true,
      data: {
        attack: { ability: "int", bonus: "", flat: false, type: { value: "melee", classification: "spell" } },
        damage: {
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "@mod", types: ["force"] })],
        },
        range: { value: "10", units: "ft", special: "", override: true },
        duration: instantDuration(),
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
        visibility: { requireMagic: true },
      } as Partial<I5eActivity>,
    }, {
      generateAttack: true,
      generateRange: false,
      generateTarget: false,
      activationOverride: { type: activationType, value: 1, condition },
    });
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: CircletOfTheSharpenedMind.SUMMON,
      activationType: "action",
      activationCondition: "Take the special Attack action: one spectral sword appears at your side for each gemstone in the circlet. They stay until you dismiss them (bonus action), fall unconscious or remove the circlet",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        duration: { value: "", units: "spec", special: "Until you dismiss them, fall unconscious or remove the circlet", override: true },
        target: { override: true, affects: { type: "self", count: "", choice: false, special: "" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      CircletOfTheSharpenedMind.swordAttack(
        "Spectral Sword",
        "special",
        "Part of the special Attack action, once on each of your turns: one attack per gemstone in the circlet (2 when found, up to 4). Weapon attacks your Attack action allows can replace as many of these",
      ),
      CircletOfTheSharpenedMind.swordAttack(
        "Spectral Sword: Opportunity",
        "reaction",
        "When a hostile creature's movement provokes an opportunity attack from you, while the swords are summoned: one sword attack instead",
      ),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Circlet of the Sharpened Mind: Spectral Swords",
        activityMatch: CircletOfTheSharpenedMind.SUMMON,
        tokenChanges: [
          helper.upgradeChange(10, 20, "token.light.bright"),
          helper.upgradeChange(20, 20, "token.light.dim"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Spectral swords float at your side, shedding bright light in a 10-foot radius and dim light for an additional 10 feet. Remove this effect when you dismiss them.",
        },
      },
    ];
  }

  /** A trinket's proficiency (0) would drop the proficiency bonus the text gives the sword attacks. */
  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.proficient", 1);
      },
    };
  }

}
