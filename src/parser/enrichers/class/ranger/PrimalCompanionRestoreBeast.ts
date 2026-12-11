import DDBEnricherData from "../../data/DDBEnricherData";
import { usesPatch } from "../../data/ActivityShapes";

export default class PrimalCompanionRestoreBeast extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Restore Beast With Spell Slot",
      activationType: "action",
      activationCondition: "Takes 1 minute to be restored to life",
      targetType: "creature",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          bonus: "300",
          types: ["healing"],
        }),
        consumption: {
          targets: [
            {
              type: "spellSlots",
              value: "1",
              target: "1",
              scaling: { mode: "level", formula: "" },
            },
          ],
          scaling: {
            allowed: true,
            max: "",
          },
          spellSlot: true,
        },
        uses: usesPatch({ spent: null, max: "" }),
        midiProperties: {
          confirmTargets: "default",
        },
      },
    };
  }

  // get type() {
  //   return DDBEnricherData.ACTIVITY_TYPES.FORWARD;
  // }

  // get activity(): IDDBActivityData {
  //   return {
  //     name: "Restore Beast With Spell Slot",
  //     activationType: "action",
  //     activationCondition: "Takes 1 minute to be restored to life",
  //     data: {
  //       activity: {
  //         id: "summonPriCSclNe1",
  //       },
  //       consumption: {
  //         targets: [
  //           {
  //             type: "spellSlots",
  //             value: "1",
  //             target: "1",
  //             scaling: {},
  //           },
  //         ],
  //         scaling: {
  //           allowed: true,
  //           max: "",
  //         },
  //         spellSlot: true,
  //       },
  //       uses: usesPatch({ spent: null, max: "" }),
  //       midiProperties: {
  //         confirmTargets: "default",
  //       },
  //     },
  //   };
  // }
}
