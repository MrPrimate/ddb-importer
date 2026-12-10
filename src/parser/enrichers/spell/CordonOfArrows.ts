import DDBEnricherData from "../data/DDBEnricherData";
import { area } from "./_SpellRegions";
import { rangePatch } from "../data/ActivityShapes";

/**
 * The ammunition is planted in the ground and the area is everything within 30 feet of it. The
 * 2014 spell plants it at a point within range, a fixed sphere; the 2024 spell plants it in the
 * caster's space, an area centred on the caster that stays put when the caster moves on. The 2014
 * spell deals 1d6 piercing, the 2024 one 2d4.
 * Both printings fire the save when a creature other than the caster passes into the area or ends
 * its turn there. Each trigger is its own behavior: the entry's once-per-turn gate covers the "for
 * the first time on a turn" wording, and an entry does not swallow the end-of-turn strike. Planting the ammunition beside a creature is not entering (enterOn "movement"), so
 * nothing rolls as the spell is cast. Skipping the creatures the caster designates and counting
 * the remaining pieces of ammunition are left to the table.
 */
export default class CordonOfArrows extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: this.is2014 ? area("sphere", "30") : area("radius", "30", { stationary: true }),
        behaviors: [
          ...DDBEnricherData.BehaviorHelper.activityPerEvent({
            events: ["tokenEnter", "tokenTurnEnd"],
            activityName: "Ongoing Save",
            // "a creature other than you", and only one passing into the area counts
            excludeSelf: true,
            enterOn: "movement",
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
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          noSpellslot: true,
          generateSave: true,
          saveOverride: {
            ability: ["dex"],
            dc: {
              formula: "",
              calculation: "spellcasting",
            },
          },
          generateDamage: true,
          // a higher slot plants more ammunition, not more damage
          damageParts: [
            this.is2014
              ? DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "piercing", scalingMode: "none" })
              : DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, type: "piercing", scalingMode: "none" }),
          ],
          activationOverride: {
            type: "special",
            condition: "Enters within 30 feet of the ammunition or ends its turn there (consumes one piece)",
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
            range: rangePatch({ units: "spec", override: true }),
            // a creature that succeeds takes no damage
            damage: { onSave: "none" },
          },
        },
      },
    ];
  }

}
