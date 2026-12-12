import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Alien Piping: one Wisdom save for whichever melody the selang plays, so each melody is its own
 * effect on that save and the GM applies the one played. Capering, Captivating, Disorienting and
 * Haunting last until the end of the target's next turn; Drowsy lasts 10 minutes. midi-qol prompts
 * for the one applied (chooseEffects). The forced movement and waking the sleeper are by hand.
 */
export default class AlienPiping extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { data: { midiProperties: { chooseEffects: true } } };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    const nextTurn = { expiry: "targetEnd" as const };
    return [
      {
        name: "Capering",
        options: { ...nextTurn, description: "It must use all its movement dancing in place, and has Disadvantage on attack rolls and Dexterity saving throws." },
        changes: [C.disadvantageAttackChange(), C.disadvantageAbilitySaveChange("dex")],
      },
      { name: "Captivating", statuses: ["Charmed"], options: nextTurn },
      { name: "Disorienting", statuses: ["Incapacitated"], options: { ...nextTurn, description: "When it moves, it moves in a random direction." } },
      { name: "Drowsy", statuses: ["Unconscious"], options: { durationSeconds: 600, description: "It wakes if it takes damage or another creature uses an action to shake it awake." } },
      { name: "Haunting", statuses: ["Frightened"], options: { ...nextTurn, description: "It must Dash away from the selang by the safest route." } },
    ];
  }

}
