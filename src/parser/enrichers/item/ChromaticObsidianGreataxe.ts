import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, weaponRange } from "./_ItemActivities";

/**
 * Chromatic Obsidian Greataxe (The Griffon's Saddlebag: Book Two), +1: on a 20 the target makes a
 * DC 15 Constitution save against 1d6 each of cold, fire, lightning and radiant, half on a success.
 * Each die that rolls a 6 adds its type's effect, offered on the save whatever its result: cold
 * halves its speed and lightning stops its reactions until the end of your next turn, fire burns
 * it for 6 more at the end of its next turn (its own damage roll), and radiant gives the next
 * attack against it before the end of your next turn Advantage (AC5e one roll, or a midi grant).
 */
export default class ChromaticObsidianGreataxe extends WeaponProperties {

  static BURST = "Chromatic Burst";
  static BURN = "Lingering Flame";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(ChromaticObsidianGreataxe.BURST, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "15" },
        damageParts: ["cold", "fire", "lightning", "radiant"].map((type) => DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: [type] })),
        onSave: "half",
        condition: "When you roll a 20 on an attack roll with this weapon. Roll each die separately: apply the effect of each type that rolled a 6",
        range: weaponRange(this),
      }),
      itemProperty(ChromaticObsidianGreataxe.BURN, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ bonus: "6", types: ["fire"] })],
        condition: "At the end of the target's next turn, when the burst's fire die rolled a 6",
        range: weaponRange(this),
        noeffect: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const base = { activityMatch: ChromaticObsidianGreataxe.BURST, onSave: true };
    return [
      {
        ...base,
        name: "Chromatic Burst: Cold",
        changes: [helper.movementMultiplierChange("0.5", 50)],
        options: { transfer: false, durationSeconds: 6, expiry: "sourceEnd", description: "Speed halved until the end of the greataxe wielder's next turn (the cold die rolled a 6)." },
      },
      {
        ...base,
        name: "Chromatic Burst: Fire",
        options: { transfer: false, durationSeconds: 6, expiry: "targetEnd", description: "Takes an extra 6 fire damage at the end of its next turn (the fire die rolled a 6)." },
      },
      {
        ...base,
        name: "Chromatic Burst: Lightning",
        midiChanges: [helper.midiNoReactionsChange()],
        options: { transfer: false, durationSeconds: 6, expiry: "sourceEnd", description: "Can't take reactions until the end of the greataxe wielder's next turn (the lightning die rolled a 6)." },
      },
      {
        ...base,
        name: "Chromatic Burst: Radiant",
        ac5eChanges: [helper.ac5eChange("usesCount=1; 1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
        midiChanges: [helper.signedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
        // DAE ends it on the first attack, as AC5e's usesCount does
        daeSpecialDurations: ["isAttacked"],
        options: { transfer: false, durationSeconds: 6, expiry: "sourceEnd", description: "The next attack roll made against it before the end of the greataxe wielder's next turn has Advantage (the radiant die rolled a 6)." },
      },
    ];
  }

}
