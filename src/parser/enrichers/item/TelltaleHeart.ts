import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Telltale Heart, in the Player Pack (150, 2014 rules) and the Campaign Guide (208, 2024 rules). In the
 * Player Pack it gives Advantage on saves against being frightened (AC5e, on a save that carries the
 * condition) and a DC 15 Wisdom save against an effect that frightens you without one; in the Campaign
 * Guide the DC 15 Wisdom save ends the Frightened condition when you gain it, with no Advantage. That
 * save is the parsed one and spends nothing. Once per long rest (Player Pack) or dawn (Campaign Guide),
 * listening to it gives Advantage on an Intelligence check: an AC5e opt-in on the check that spends the
 * use, or without AC5e a disabled effect to enable and the Listen utility to spend it.
 */
export default class TelltaleHeart extends DDBEnricherData {

  get period(): string {
    return this.is2014 ? "long rest" : "dawn";
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Resist Fear",
      activationType: "special",
      activationCondition: this.is2014
        ? "An effect would frighten you without a saving throw"
        : "When you gain the Frightened condition: on a success, it ends",
      overrideActivation: true,
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Listen to the Heart", {
        condition: "When you make an Intelligence check while holding the stone: Advantage on it",
        charges: "1",
      }),
    ];
  }

  /** The AC5e opt-in spends the use itself; without AC5e, a disabled fallback and the Listen utility. */
  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const fearless: IDDBEffectHint = {
      name: "Telltale Heart: Fearless",
      ac5eOnly: true,
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Advantage on saving throws against becoming frightened. Automated for a save that carries the Frightened condition.",
      },
      ac5eChanges: [
        helper.ac5eChange("riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.advantage"),
      ],
    };
    return [
      ...(this.is2014 ? [fearless] : []),
      {
        name: "Telltale Heart: Listening",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`optin; ability.int; usesCount=Item.${helper.SELF_IDENTIFIER}; name=Telltale Heart; description=Listen to the heart (its ${this.period} use): Advantage on this Intelligence check`, 20, "flags.automated-conditions-5e.check.advantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description: `Advantage on an Intelligence check you listen to the heart for, once per ${this.period}.` },
      },
      {
        name: "Telltale Heart: Listening",
        ac5eNever: true,
        changes: [helper.abilityCheckRollModeChange("int", helper.ADVANTAGE)],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: `Advantage on an Intelligence check you listen to the heart for, once per ${this.period}. Enable this effect for the check and spend the use with Listen to the Heart.`,
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import this is its only use
    return itemUses(this, "1", [{ period: this.is2014 ? "lr" : "dawn", type: "recoverAll", formula: "" }]);
  }

}
