import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Silencing Satchel (D&D Beyond Drops): DDB's DC 15 Charisma save spending a charge, the target cursed
 * for 1 minute with its mouth sealed: no spells with a Verbal component, potions, food or drink. The
 * curse also applies Silenced, which midi-qol reads to block Verbal spells; the potions, food and the
 * repeat save at the end of each turn are by hand.
 */
export default class SilencingSatchel extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Silencing Hex",
        statuses: ["Cursed", "Silenced"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Your mouth is sealed shut: you can't cast spells with a Verbal component, consume potions, or take in food or drink. Repeat the DC 15 Charisma save at the end of each of your turns, ending the curse on a success.",
        },
      },
    ];
  }

}
