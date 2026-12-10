import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Magebane Poison (The Griffon's Saddlebag: Book Two): one dose. A creature that ingests it makes a
 * DC 19 Constitution save: 4d6 poison and poisoned for 1 hour on a failure, half the damage and not
 * poisoned on a success. A spellcaster also takes 4d6 psychic (halved alike), can't cast cantrips
 * while poisoned, and casts leveled spells only with a slot 4 levels higher. DDB's one save always
 * deals the psychic dice, so the spellcaster's version is its own activity.
 */
export default class MagebanePoison extends DDBEnricherData {

  static INGEST = "Ingest";

  static CASTER = "Ingest (Spellcaster)";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  static dose(name: string, parts: I5eDamagePart[], condition: string): IDDBAdditionalActivity {
    return itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["con"], formula: "19" },
      damageParts: parts,
      onSave: "half",
      activationType: "action",
      condition,
      range: { value: null, units: "touch" },
      charges: "1",
      data: { duration: activityDuration({ units: "hour", value: "1" }) },
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const poison = DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["poison"] });
    return [
      MagebanePoison.dose(MagebanePoison.INGEST, [poison], "A creature ingests the poison"),
      MagebanePoison.dose(MagebanePoison.CASTER, [poison, DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["psychic"] })], "A spellcaster ingests the poison"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Magebane Poison: Poisoned",
        activityMatch: MagebanePoison.INGEST,
        statuses: ["Poisoned"],
        options: { transfer: false, durationSeconds: 3600, description: "Poisoned for 1 hour." },
      },
      {
        name: "Magebane Poison: Poisoned Spellcaster",
        activityMatch: MagebanePoison.CASTER,
        statuses: ["Poisoned"],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Poisoned for 1 hour. You can't cast cantrips, and you can cast a spell of 1st level or higher only with a spell slot at least 4 levels higher than the slot it needs, without the benefits of the higher slot.",
        },
      },
    ];
  }

}
