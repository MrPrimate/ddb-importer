import DDBEnricherData from "../data/DDBEnricherData";
import { regionPlacer, regionTrigger } from "../data/RegionBuilders";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Shield of the Hidden Lord: +2 AC and fire resistance (DDB's modifiers), and 3 charges regained at
 * dawn for fireball (1) or wall of fire (2, 1 minute, no concentration), save DC 21; DDB ships both
 * item spells. The aura of dread is the shield's own power, once per dawn: for 1 minute, each
 * hostile creature starting its turn within 20 feet makes a DC 18 Wisdom save or is frightened
 * until the start of its next turn. The parser built that save spending a charge at touch range;
 * it is a 20-foot emanation with its own dawn use, whose region fires the save at each enemy that
 * starts its turn inside (the Orb of Damara's Fear Aura). A successful save's 24-hour immunity is
 * by hand.
 */
export default class ShieldOfTheHiddenLord extends DDBEnricherData {

  static AURA = "Aura of Dread";

  static SAVE = "Aura of Dread Save";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      regionPlacer(ShieldOfTheHiddenLord.AURA, {
        template: { type: "radius", size: "20" },
        affects: "enemy",
        activationType: "special",
        activationCondition: "The shield chooses, at any time during your turn (not a power you control)",
        duration: durationPatch({ units: "minute", value: "1", special: "" }),
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnStart"],
            activityName: ShieldOfTheHiddenLord.SAVE,
            excludeSelf: true,
          }),
        ],
      }),
      regionTrigger(ShieldOfTheHiddenLord.SAVE, {
        affects: "enemy",
        condition: "A creature hostile to you starts its turn within 20 feet of the shield; one that succeeds is immune to this aura for 24 hours",
        save: { ability: ["wis"], dc: "18" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Aura of Dread: Frightened",
        activityMatch: ShieldOfTheHiddenLord.SAVE,
        statuses: ["Frightened"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "targetStart",
          description: "Frightened until the start of its next turn. A creature that succeeds is immune to the aura for 24 hours.",
        },
      },
    ];
  }

}
