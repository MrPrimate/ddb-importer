import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Ruinous Flail (The Book of Many Things): +1 (DDB's), double damage to objects (text). On a hit, for
 * the flail's use per dawn: the parsed DC 15 Constitution save or poisoned for a minute, taking 2d4
 * necrotic at the start of each of its turns (Ruinous Decay) and repeating the save at the end (midi
 * OverTime). The parse put the minute on the attack, and its bare save's effect expired at turn start; the save is rebuilt.
 */
export default class RuinousFlail extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return { data: { duration: { value: "", units: "inst", special: "", override: true } } };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Ruinous Strike", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "When you hit a creature with the flail",
        save: { ability: ["con"], formula: "15" },
        charges: "1",
        data: { duration: { value: "1", units: "minute", special: "", override: true } as I5eActivity["duration"] },
      }),
      itemProperty("Ruinous Decay", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "At the start of each of the poisoned creature's turns",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, type: "necrotic" })],
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"] },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Ruinous Flail: Poisoned",
      activityMatch: "Ruinous Strike",
      statuses: ["Poisoned"],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Poisoned: [[/damage 2d4 necrotic]] at the start of each of your turns. Repeat the DC 15 Constitution save at the end of each of your turns, ending the effect on a success.",
      },
      midiChanges: [
        // the turn-start damage carries no save (the helper always adds one); the save is at the end
        { key: "flags.midi-qol.OverTime", type: "override", value: `turn=start,label=${this.data.name} (Start of Turn),damageRoll=2d4,damageType=necrotic,killAnim=true`, priority: 20 },
        DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: 15 }),
      ],
    }];
  }

}
