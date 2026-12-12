import DDBEnricherData from "../../data/DDBEnricherData";
import { castSpellPatch } from "../../data/ActivityShapes";

export default class WalkerInDreams extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Dream",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateConsumption: false,
          generateSpell: true,
        },
        overrides: {
          addItemConsume: true,
          addSpellUuid: "Dream",
          data: {
            spell: castSpellPatch({ spellbook: false }),
          },
        },
      },
      {
        init: {
          name: "Scrying",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateConsumption: false,
          generateSpell: true,
        },
        overrides: {
          addItemConsume: true,
          addSpellUuid: "Scrying",
          data: {
            spell: castSpellPatch({ spellbook: false }),
          },
        },
      },
      {
        init: {
          name: "Teleportation Circle",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateConsumption: false,
          generateSpell: true,
        },
        overrides: {
          addItemConsume: true,
          addSpellUuid: "Teleportation Circle",
          data: {
            spell: castSpellPatch({ spellbook: false }),
          },
        },
      },
    ];
  }

}
