import DDBEnricherData from "../data/DDBEnricherData";
import { area } from "./_SpellRegions";

/**
 * A 30-foot-radius, 5-foot-deep swirl of water centred on a point within range: a fixed cylinder,
 * not an emanation, which would attach to the token that cast it.
 * The area is difficult terrain, and the region fires the save only on turn start, because the
 * spell harms a creature that starts its turn there and entering does nothing. It fires for any
 * creature, the caster included. Nothing branches on the printing. A failed save deals the damage,
 * which the spell never scales; the 10-foot pull toward the centre is left to the table.
 */
export default class Maelstrom extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: area("cylinder", "30", { height: "5" }),
        behaviors: [
          DDBEnricherData.BehaviorHelper.difficultTerrain(),
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnStart"],
            activityName: "Ongoing Save",
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Ongoing Save",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          noSpellslot: true,
          generateSave: true,
          saveOverride: {
            ability: ["str"],
            dc: {
              formula: "",
              calculation: "spellcasting",
            },
          },
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, type: "bludgeoning", scalingMode: "none" }),
          ],
          activationOverride: {
            type: "special",
            condition: "Starts its turn in the area",
          },
          targetOverride: {
            override: true,
            affects: {
              count: "1",
              type: "creature",
            },
            template: {},
          },
        },
        overrides: {
          data: {
            range: {
              override: true,
              units: "spec",
            },
            damage: { onSave: "none" },
          },
        },
      },
    ];
  }

}
