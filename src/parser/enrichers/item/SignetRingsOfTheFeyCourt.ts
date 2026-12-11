import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

const SEASONS = [
  { season: "Spring", type: "radiant" },
  { season: "Summer", type: "fire" },
  { season: "Autumn", type: "necrotic" },
  { season: "Winter", type: "cold" },
];

/**
 * Signet Rings of the Fey Court (The Griffon's Saddlebag: Book One): worn as a set of four, you know
 * druidcraft (DDB's cast) and gain the Elf's Trance (text). Each ring holds 2 charges back on a Long Rest
 * (8 item uses; spending a particular ring's is by hand). A Reaction and a charge of the matching ring,
 * on taking Radiant, Fire, Necrotic or Cold damage, give Resistance to it until the start of your next
 * turn (Season's Resistance per season). A Reaction and any 2 charges, when an enemy targets you with a
 * spell or magical effect, give Advantage on saves against spells and magical effects until then (Magic
 * Resistance, DDB's reaction utility).
 */
export default class SignetRingsOfTheFeyCourt extends DDBEnricherData {

  static MAGIC = "Magic Resistance";

  static seasonName(season: string): string {
    return `Season's Resistance: ${season}`;
  }

  override get activity(): IDDBActivityData {
    return {
      name: SignetRingsOfTheFeyCourt.MAGIC,
      activationType: "reaction",
      activationCondition: "An enemy targets you with a spell or other magical effect: expend any 2 charges from the rings",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "2",
      targetSelf: true,
      rangeSelf: true,
      data: {
        duration: activityDuration({ units: "round", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return SEASONS.map(({ season, type }) => itemFeature(SignetRingsOfTheFeyCourt.seasonName(season), {
      activationType: "reaction",
      condition: `You take ${type.charAt(0).toUpperCase()}${type.slice(1)} damage: expend a charge of the ${season.toLowerCase()} ring. The Resistance covers the triggering damage`,
      charges: "1",
      duration: activityDuration({ units: "round", value: "1" }),
      effects: true,
    }));
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Signet Rings of the Fey Court: Magic Resistance",
        activityMatch: SignetRingsOfTheFeyCourt.MAGIC,
        midiChanges: [helper.customChange("1", 5, "flags.midi-qol.magicResistance.all")],
        ac5eChanges: [helper.ac5eChange("isSpell || isMagical", 20, "flags.automated-conditions-5e.save.advantage")],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Advantage on saving throws against spells and other magical effects until the start of your next turn, including the triggering one.",
        },
      },
      ...SEASONS.map(({ season, type }) => ({
        name: `Signet Rings of the Fey Court: ${season}`,
        activityMatch: SignetRingsOfTheFeyCourt.seasonName(season),
        changes: [helper.damageResistanceChange(type)],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart" as const,
          description: `Resistance to ${type.charAt(0).toUpperCase()}${type.slice(1)} damage until the start of your next turn, including the triggering damage.`,
        },
      })),
    ];
  }

  // DDB's restricted choice of resistances is the Season's Resistance reactions
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "8", [{ period: "lr", type: "recoverAll" }]);
  }

}
