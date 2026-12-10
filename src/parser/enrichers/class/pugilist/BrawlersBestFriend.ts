import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch, rangePatch } from "../../data/ActivityShapes";

/**
 * Brawler's Best Friend (Dog & Hound). Coordinated Attack (level 6) lets the hound deal Force damage
 * instead of its normal type, which belongs to the hound: "Hound Benefits" enchants one of the
 * summoned hound's attacks to add Force to its damage types.
 */
export default class BrawlersBestFriend extends DDBEnricherData {

  static BENEFITS_ACTIVITY = "Hound Benefits";

  static BENEFITS_PROFILE_ID = "houndBenefits006";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get activity(): IDDBActivityData {
    return {
      id: "summonHound11111",
      name: "Summon After Long Rest",
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      activationType: "action",
      // the long rest summon is free: the parser also reads the 2 Moxie revive cost onto it
      noConsumeTargets: true,
      addActivityConsume: true,
      noeffect: true,
      data: {
        uses: {
          spent: null,
          max: "1",
          override: true,
          recovery: [
            { period: "lr", type: "recoverAll", formula: undefined },
          ],
        },
        bonuses: {
          ac: "@abilities.con.mod",
          hd: `@classes.${this.classIdentifier("Pugilist")}.levels`,
          hp: `@classes.${this.classIdentifier("Pugilist")}.levels * 5`,
          attackDamage: "@abilities.con.mod",
        },
        match: {
          proficiency: true,
          attacks: true,
          saves: true,
          ability: "con",
          disposition: true,
        },
        visibility: {
          identifier: this.classIdentifier("Pugilist"),
        },
      },
    };
  }

  get benefitsActivity(): IDDBAdditionalActivity {
    return {
      init: {
        name: BrawlersBestFriend.BENEFITS_ACTIVITY,
        type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
      },
      build: {
        generateActivation: true,
        generateConsumption: false,
        generateTarget: true,
        generateRange: true,
        generateDuration: true,
        activationOverride: {
          type: "special",
          value: null,
          condition: "After you summon your hound, enchant its Bite",
        },
        targetOverride: { override: true, affects: { type: "object", count: "1" }, template: {} },
        rangeOverride: rangePatch({ units: "spec", value: null, special: "Your hound" }),
        durationOverride: durationPatch({ units: "perm", value: "", special: "Until the hound flees or is replaced" }),
      },
      overrides: {
        noConsumeTargets: true,
        noTemplate: true,
        data: {
          visibility: {
            identifier: this.classIdentifier("Pugilist"),
            level: { min: 6, max: null },
          },
          restrictions: {
            type: "weapon",
            allowMagical: true,
          },
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Coordinated Attack: Hound Benefits",
        activityMatch: BrawlersBestFriend.BENEFITS_ACTIVITY,
        changes: [
          DDBEnricherData.ChangeHelper.addChange("force", 20, "system.damage.base.types"),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "The hound can deal Force damage instead of its normal damage type.",
        },
        data: {
          _id: BrawlersBestFriend.BENEFITS_PROFILE_ID,
          system: { magical: false },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: {
        max: "",
        recovery: [],
      },
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbBrawlersBestFriend">
<p><strong>Implementation Details</strong></p>
<p>From Pugilist level 6, use Hound Benefits after summoning the hound and enchant its Bite: the Bite can then deal Force damage instead of its normal type (Coordinated Attack).</p>
</section>`,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Restore Hound With Moxie",
          type: DDBEnricherData.ACTIVITY_TYPES.FORWARD,
        },
        build: {
        },
        overrides: {
          activationType: "action",
          addItemConsume: true,
          itemConsumeTargetName: "Moxie",
          itemConsumeValue: 2,
          data: {
            activity: {
              id: "summonHound11111",
            },
            uses: { spent: null, max: "" },
            midiProperties: {
              confirmTargets: "default",
            },
          },
        },
      },
      this.benefitsActivity,
    ];
  }

  override get parseAllChoiceFeatures(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
