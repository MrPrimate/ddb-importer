import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemActivity, itemFeature, itemHeal, itemProperty } from "./_ItemActivities";
import { activityRange, instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Runestone of the Wild Titan (The Crooked Moon Part One), a relic whose Strength and Constitution
 * save bonus DDB's records carry.
 *
 * - Crushing Weight (all): a Bonus Action setting the stone on a Prone creature within 5 feet,
 *   Restrained until it takes an action to win a Strength save at DC 16 + the bonus.
 * - Boulder Throw and Recall (Very Rare+): a ranged attack with Strength and your Proficiency
 *   Bonus (a Simple weapon: the trinket is marked proficient, which dnd5e otherwise gives only an
 *   NPC, so a character's attack would lack it and an NPC's would double it), ranges of twice and five
 *   times your Strength score (the long range in the range's note), 2d10 Bludgeoning (3d10 Legendary, double against objects) and the
 *   same Strength save or Prone; a Bonus Action calling it back from within a mile.
 * - Primal Vitality (Legendary): on fertile soil or unworked stone, 2d6 + Strength modifier
 *   Temporary Hit Points at the start of each turn, and Advantage on Strength and Constitution
 *   saves (an AC5e opt-in).
 */
export default class RunestoneOfTheWildTitan extends CrookedMoonRelic {

  static WEIGHT = "Crushing Weight";

  static THROW = "Boulder Throw";

  static TOPPLE = "Boulder Throw: Knock Prone";

  get relicKey(): string {
    return "ddbRunestoneOfTheWildTitan";
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    const activities: IDDBAdditionalActivity[] = [
      itemFeature(RunestoneOfTheWildTitan.WEIGHT, {
        activationType: "bonus",
        condition: "Set the stone on a Prone creature within 5 feet of you",
        targetCreature: true,
        range: { value: "5", units: "ft" },
        duration: { value: "", units: "spec", special: "Until the creature pushes the stone free" },
        effects: true,
      }),
      itemProperty(`${RunestoneOfTheWildTitan.WEIGHT}: Push Free`, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], formula: `${this.dc}` },
        condition: "The Restrained creature takes an action to push the stone free, ending the condition on a success",
        range: { value: "5", units: "ft" },
        noeffect: true,
        data: instant,
      }),
    ];
    if (this.veryRare) {
      activities.push(
        itemActivity(RunestoneOfTheWildTitan.THROW, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
          // DDB's parse makes no attack, so the importer's attuned-only rule doesn't reach this one
          requireMagic: true,
          data: {
            attack: { ability: "str", bonus: "", flat: false, type: { value: "ranged", classification: "weapon" } },
            damage: {
              includeBase: false,
              parts: [DDBEnricherData.basicDamagePart({ number: this.legendary ? 3 : 2, denomination: 10, bonus: "@mod", types: ["bludgeoning"] })],
            },
            duration: instantDuration(),
          },
        }, {
          activationOverride: {
            type: "action",
            value: 1,
            condition: this.legendary
              ? "Throw the stone (a Simple Ranged weapon, Heavy and Thrown); double damage to objects and structures"
              : "Throw the stone (a Simple Ranged weapon, Heavy and Thrown)",
          },
          rangeOverride: activityRange({ units: "ft", value: "@abilities.str.value * 2", special: "Long range five times your Strength score in feet" }),
          targetOverride: targetPatch({
            type: "creatureOrObject",
            count: "1",
            choice: false,
            template: {},
            override: true,
          }) as IDDBActivityBuild["targetOverride"],
        }),
        itemProperty(RunestoneOfTheWildTitan.TOPPLE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
          save: { ability: ["str"], formula: `${this.dc}` },
          condition: "A creature hit by the thrown stone",
          range: { value: null, units: "spec", special: "The creature hit" },
          data: instant,
        }),
        itemFeature("Recall", {
          activationType: "bonus",
          condition: "Call the stone back from within 1 mile: it appears in your empty hand, or at your feet",
        }),
      );
    }
    if (this.legendary) {
      activities.push(itemHeal("Primal Vitality", DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, bonus: "@abilities.str.mod", types: ["temphp"] }), {
        condition: "At the start of each of your turns while you stand on fertile soil or unworked stone",
        selfTarget: true,
        data: instant,
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const effects: IDDBEffectHint[] = [
      {
        name: RunestoneOfTheWildTitan.WEIGHT,
        activityMatch: RunestoneOfTheWildTitan.WEIGHT,
        statuses: ["Restrained"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: `Pinned under the runestone: Restrained until the creature takes an action and succeeds on a DC ${this.dc} Strength saving throw to push it free.`,
        },
      },
    ];
    if (this.veryRare) {
      effects.push({
        name: "Knocked Prone",
        activityMatch: RunestoneOfTheWildTitan.TOPPLE,
        statuses: ["Prone"],
        options: { transfer: false, durationSeconds: null, expiry: null },
      });
    }
    if (this.legendary) {
      const name = "Primal Vitality";
      const description = "Advantage on Strength and Constitution saving throws while you stand on fertile soil or unworked stone.";
      effects.push(
        {
          name,
          ac5eOnly: true,
          ac5eChanges: [
            helper.ac5eChange(`optin; ability.str || ability.con; name=${name}; description=You stand on fertile soil or unworked stone`, 20, "flags.automated-conditions-5e.save.advantage"),
          ],
          options: { transfer: true, durationSeconds: null, expiry: null, description },
        },
        {
          name,
          ac5eNever: true,
          changes: ["str", "con"].map((ability) => helper.abilitySaveRollModeChange(ability, helper.ADVANTAGE)),
          options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect while you do.` },
        },
      );
    }
    return effects;
  }

  override get override(): IDDBOverrideData {
    return {
      ...this.rootOverride,
      ...(this.veryRare ? { data: { system: { proficient: 1 } } } : {}),
    };
  }

}
