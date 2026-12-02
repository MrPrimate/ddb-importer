import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, fillUnstagedMagicalBonus, itemFeature, itemUses } from "./_ItemActivities";

/**
 * Mythcarver, a Vestige of Divergence (Tal'Dorei Campaign Setting Reborn; Dormant, Awakened, Exalted,
 * the unsuffixed record carrying the exalted text): a finesse longsword with a +1, +2 or +3 bonus,
 * and from awakened an extra 1d6 force on a hit (DDB's). Targeting an ally with Bardic Inspiration
 * gives Advantage on attacks with the sword until the end of your turn (a rule on this sword's
 * attacks). Awakened: an enemy you target with Bardic Inspiration has Disadvantage on its next
 * saving throw (AC5e once; without it the save modes, deleted by hand). Exalted: as an action, four
 * melee attacks with the sword and then a level of exhaustion, once per long rest (the item's use,
 * kept spent across a re-import). The unsuffixed record gets the exalted +3 DDB left off.
 */
export default class Mythcarver extends DDBEnricherData {

  static INSPIRED = "Inspired Strikes";

  static DISCORD = "Discordant Inspiration";

  get stage(): number {
    return artifactStage(this.ddbParser?.originalName ?? this.name);
  }

  /** The parse gave the sword's attack the turn-long Advantage's duration. */
  override get activity(): IDDBActivityData {
    return { primaryOnly: true, data: { duration: { value: "", units: "inst", special: "", override: true } } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(Mythcarver.INSPIRED, {
        condition: "You target an ally with your Bardic Inspiration",
        duration: { value: "", units: "spec", special: "Until the end of your turn" },
        effects: true,
      }),
      ...(this.stage >= 1
        ? [itemFeature(Mythcarver.DISCORD, {
          condition: "You use your Bardic Inspiration to affect an enemy while wielding the sword",
          range: { value: "60", units: "ft" },
          targetCreature: true,
          duration: { value: "", units: "spec", special: "Until its next saving throw" },
          effects: true,
        })]
        : []),
      ...(this.stage >= 2
        ? [itemFeature("Spirit of the Sword", {
          activationType: "action",
          condition: "Make four melee attacks with the sword, then gain 1 level of exhaustion",
          charges: "1",
        })]
        : []),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const abilities = DICTIONARY.actor.abilities.map((ability) => ability.value);
    const discord = "Disadvantage on your next saving throw.";
    return [
      {
        name: "Mythcarver: Inspired Strikes",
        activityMatch: Mythcarver.INSPIRED,
        changes: [helper.ruleAdvantageChange("attack", { conditions: [this.selfIdentifierFilter] })],
        options: { transfer: false, expiry: "turnEnd", description: "Advantage on attack rolls with Mythcarver until the end of your turn." },
      },
      ...(this.stage >= 1
        ? [
          {
            name: "Mythcarver: Discordant",
            activityMatch: Mythcarver.DISCORD,
            ac5eOnly: true,
            ac5eChanges: [helper.ac5eChange("once", 20, "flags.automated-conditions-5e.save.disadvantage")],
            options: { transfer: false, durationSeconds: null, expiry: null, description: discord },
          },
          {
            name: "Mythcarver: Discordant",
            activityMatch: Mythcarver.DISCORD,
            ac5eNever: true,
            changes: abilities.map((ability) => helper.disadvantageAbilitySaveChange(ability)),
            options: { transfer: false, durationSeconds: null, expiry: null, description: `${discord} Delete the effect after that save.` },
          },
        ]
        : []),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...(this.stage >= 2 ? itemUses(this, "1", [{ period: "lr", type: "recoverAll", formula: "" }]) : {}),
      func: ({ enricher }) => fillUnstagedMagicalBonus(enricher, 3),
    };
  }

}
