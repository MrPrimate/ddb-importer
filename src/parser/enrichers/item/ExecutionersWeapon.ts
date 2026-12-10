import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, offMidiHitPath } from "./_ItemActivities";
import { renameRestrictedAttacks } from "./_RestrictedAttacks";
import { instantDuration } from "../data/ActivityShapes";

/**
 * The Executioner's Axe, Battleaxe, Greataxe, Halberd and Handaxe (2024 Dungeon Master's Guide):
 * +1 (DDB's), and DDB's "Restriction: Any Humanoid" attack with the extra 2d6 Slashing, renamed. The
 * Temporary Hit Points equal to that extra damage are a self heal with the amount entered as its
 * situational bonus, kept off Midi-QOL's hit path, which would otherwise roll it as 0 on every hit.
 */
export default class ExecutionersWeapon extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      offMidiHitPath(itemHeal("Executioner's Temporary Hit Points", DDBEnricherData.basicDamagePart({ bonus: "0", types: ["temphp"] }), {
        condition: "You hit a Humanoid with the weapon: enter the extra Slashing damage dealt as the situational bonus",
        selfTarget: true,
        data: { duration: instantDuration() },
      })),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        renameRestrictedAttacks(enricher.data, (restriction) => (/Humanoid/i).test(restriction) ? "Against a Humanoid" : undefined);
      },
    };
  }

}
