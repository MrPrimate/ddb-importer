import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Compelling Vapors: a failed save brings tranquility (Charmed and unable to attack) or turmoil
 * (attacking the nearest creature other than the oozasis), so each is its own effect on the save
 * and the GM applies the one suffered; midi-qol prompts for it (chooseEffects). Both last up to a
 * minute and end on a save at the end of each of the creature's turns.
 */
export default class CompellingVapors extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { data: { midiProperties: { chooseEffects: true } } };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Tranquility",
        statuses: ["Charmed"],
        options: { durationSeconds: 60, description: "Charmed and can't attack. Repeat the save at the end of each turn." },
      },
      {
        name: "Turmoil",
        options: {
          durationSeconds: 60,
          description: "Can't tell friend from foe: each turn it moves to and attacks the nearest creature other than the oozasis, or wanders in a random direction. Repeat the save at the end of each turn.",
        },
      },
    ];
  }

}
