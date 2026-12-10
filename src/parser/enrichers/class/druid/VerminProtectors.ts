import DDBEnricherData from "../../data/DDBEnricherData";
import { activityDuration, durationPatch, rangePatch, selfRange } from "../../data/ActivityShapes";

/**
 * Vermin Protectors (Circle of Vermin, D&D Beyond Drops December 2026). A Bonus Action manifests a
 * 5-foot Emanation of spirit vermin around the druid for 10 minutes, once per Long Rest; a use of
 * Wild Shape restores it. DDB models the active state as a toggled option ("Activate Vermin
 * Protectors") whose actions are the two benefits, so the option is not built and its actions are
 * activities here: Cloak of Scurrying Limbs (Disengage and Dash as a Bonus Action) and Infectious
 * Bites (a Constitution save against the spell save DC, 1d8 Necrotic and a 10-foot push on a
 * failure). The self effect marks the Emanation; from level 14 Vermin Dominion's Swarm Defense
 * adds Resistance to Bludgeoning, Piercing and Slashing damage while it lasts, on a second effect
 * dnd5e offers only at that level.
 */
export default class VerminProtectors extends DDBEnricherData {

  static MANIFEST = "Manifest Vermin Protectors";

  override get noChoiceBuild(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: VerminProtectors.MANIFEST,
      activationType: "bonus",
      activationCondition: "You can also take the Disengage and Dash actions",
      addItemConsume: true,
      targetSelf: true,
      data: {
        // the Swarm Defense effect's level gate counts druid levels, not character levels
        visibility: {
          identifier: this.classIdentifier("Druid"),
        },
        duration: activityDuration({ units: "minute", value: "10" }),
        range: selfRange(),
        target: {
          override: true,
          affects: { type: "self", count: "", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "radius", size: "5", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Cloak of Scurrying Limbs",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          activationOverride: { type: "bonus", value: 1, condition: "While Vermin Protectors is active: take the Disengage and Dash actions" },
          generateConsumption: false,
          generateTarget: true,
          targetOverride: { override: true, affects: { type: "self", count: "" }, template: {} },
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", value: "", special: "" }),
        },
        overrides: {
          noConsumeTargets: true,
          noTemplate: true,
        },
      },
      {
        init: {
          name: "Infectious Bites",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateActivation: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "While Vermin Protectors is active, you hit a creature with an attack roll or your swarm familiar deals damage with Biting Menace",
          },
          generateConsumption: false,
          generateSave: true,
          saveOverride: { ability: ["con"], dc: { calculation: "wis", formula: "" } },
          generateDamage: true,
          onSave: "none",
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["necrotic"], scalingMode: "none", scalingNumber: null })],
          generateTarget: true,
          targetOverride: { override: true, affects: { type: "creature", count: "1" }, template: {} },
          generateRange: true,
          rangeOverride: rangePatch({ units: "spec", value: null, special: "The creature you hit, or your swarm familiar's target" }),
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", value: "", special: "" }),
          noeffect: true,
        },
        overrides: {
          noConsumeTargets: true,
          noTemplate: true,
        },
      },
      {
        init: {
          name: "Restore with Wild Shape",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          activationOverride: { type: "special", value: null, condition: "While Vermin Protectors has no use left (no action required)" },
          generateConsumption: true,
          generateTarget: true,
          targetOverride: { override: true, affects: { type: "self", count: "" }, template: {} },
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", value: "", special: "" }),
        },
        overrides: {
          noTemplate: true,
          addItemConsume: true,
          itemConsumeTargetName: "Wild Shape",
          additionalConsumptionTargets: [
            {
              type: "itemUses",
              target: "",
              value: "-1",
              scaling: { mode: "", formula: "" },
            },
          ],
        },
      },
    ];
  }

  // DDB counts the use on the Manifest action, which hangs off the dropped duplicate copy; a munch
  // reads the mule, whose spent use must not reach the compendium
  override get override(): IDDBOverrideData {
    return {
      uses: {
        spent: this.ddbParser.isMuncher ? 0 : this._getSpentValue("class", "Manifest Vermin Protectors") ?? 0,
        max: "1",
        recovery: [{ period: "lr", type: "recoverAll", formula: undefined }],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Vermin Protectors",
        activityMatch: VerminProtectors.MANIFEST,
        options: {
          durationSeconds: 600,
          description: "Spirit vermin surround you in a 5-foot Emanation. You can take the Disengage and Dash actions as a Bonus Action, and your hits (and your swarm familiar's Biting Menace) can force the Infectious Bites save.",
        },
      },
      {
        name: "Vermin Protectors: Swarm Defense",
        activityMatch: VerminProtectors.MANIFEST,
        changes: [
          DDBEnricherData.ChangeHelper.damageResistanceChange("bludgeoning"),
          DDBEnricherData.ChangeHelper.damageResistanceChange("piercing"),
          DDBEnricherData.ChangeHelper.damageResistanceChange("slashing"),
        ],
        options: {
          durationSeconds: 600,
          description: "Vermin Dominion: Resistance to Bludgeoning, Piercing and Slashing damage while Vermin Protectors is active and you have a swarm familiar summoned.",
        },
        data: {
          flags: {
            ddbimporter: {
              effectIdLevel: {
                min: 14,
                max: null,
              },
            },
          },
        },
      },
    ];
  }

}
