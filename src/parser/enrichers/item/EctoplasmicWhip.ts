import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Ectoplasmic Whip (Grim Hollow Campaign Guide): +1 (DDB's). Attack rolls with the whip against
 * non-Undead creatures have Advantage: an AC5e rule on this weapon's attacks, and without AC5e a
 * disabled effect to enable against such a target.
 */
export default class EctoplasmicWhip extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Ectoplasmic Whip: Phasing";
    const description = "Attack rolls made with the whip against non-Undead creatures have Advantage.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`${helper.ac5eSelfItemCondition()} && !opponentActor.creatureType.includes('undead')`, 20, "flags.automated-conditions-5e.attack.advantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name,
        ac5eNever: true,
        changes: [helper.advantageAttackChange("mwak")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: `${description} Enable this effect while attacking such a target with the whip (it covers every melee weapon attack).`,
        },
      },
    ];
  }

}
